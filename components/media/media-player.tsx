'use client'

import { CaptionsIcon, MaximizeIcon, MinimizeIcon, PauseIcon, PictureInPicture2Icon, PlayIcon, Volume2Icon, VolumeXIcon } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

import { useI18n } from '@/components/providers/preferences-provider'
import { Button } from '@/components/ui/button'
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select'
import { formatDuration } from '@/lib/datetime/time'

const RATES = [0.5, 0.75, 1, 1.25, 1.5, 2]
const SEEK_SECONDS = 5

/** 直播流等场景 duration 为 Infinity，未加载时为 NaN，都按 0 处理 */
const finite = (value: number) => (Number.isFinite(value) ? value : 0)

/** 不足一小时显示 mm:ss */
function clock(seconds: number) {
  const text = formatDuration(finite(seconds) * 1000)
  return text.startsWith('00:') ? text.slice(3) : text
}

function setCaptions(media: HTMLMediaElement | null, visible: boolean) {
  const track = media?.textTracks[0]
  if (track) track.mode = visible ? 'showing' : 'hidden'
}

type MediaState = { playing: boolean; time: number; duration: number; volume: number; muted: boolean; rate: number; waiting: boolean; failed: boolean }

const INITIAL: MediaState = { playing: false, time: 0, duration: 0, volume: 1, muted: false, rate: 1, waiting: false, failed: false }

/** 状态以媒体元素为准：画中画窗口、耳机按键、系统媒体控件都能改变播放状态，自己记一份会不同步 */
function useMedia<T extends HTMLMediaElement>() {
  const ref = useRef<T>(null)
  const [state, setState] = useState(INITIAL)

  useEffect(() => {
    const media = ref.current
    if (!media) return
    const sync = () =>
      setState({
        playing: !media.paused && !media.ended,
        time: media.currentTime,
        duration: finite(media.duration),
        volume: media.volume,
        muted: media.muted || media.volume === 0,
        rate: media.playbackRate,
        waiting: !media.paused && media.readyState < HTMLMediaElement.HAVE_FUTURE_DATA,
        failed: media.error !== null,
      })
    const events = ['play', 'pause', 'ended', 'timeupdate', 'seeking', 'seeked', 'durationchange', 'loadedmetadata', 'volumechange', 'ratechange', 'waiting', 'playing', 'canplay', 'error', 'emptied']
    for (const name of events) media.addEventListener(name, sync)
    // 元数据可能在 hydration 之前就已就绪，先同步一次
    sync()
    return () => events.forEach((name) => media.removeEventListener(name, sync))
  }, [])

  const actions = {
    toggle() {
      const media = ref.current
      if (!media) return
      // 浏览器可能拒绝播放（自动播放策略、解码失败）；失败状态由 error 事件呈现
      if (media.paused) void media.play().catch(() => undefined)
      else media.pause()
    },
    seek(time: number) {
      const media = ref.current
      if (media) media.currentTime = Math.min(finite(media.duration), Math.max(0, time))
    },
    volume(value: number) {
      const media = ref.current
      if (!media) return
      media.volume = Math.min(1, Math.max(0, value))
      media.muted = false
    },
    mute() {
      const media = ref.current
      if (!media) return
      if (media.volume === 0) media.volume = 0.5
      else media.muted = !media.muted
    },
    rate(value: number) {
      if (ref.current) ref.current.playbackRate = value
    },
    captions(visible: boolean) {
      setCaptions(ref.current, visible)
    },
  }
  return { ref, state, actions }
}

type Media = ReturnType<typeof useMedia>

/** 播放器快捷键：空格 / K 播放，← → 快退快进，↑ ↓ 音量，M 静音。焦点在滑块、下拉框、按钮上时让给控件自身 */
function handleKeys(event: React.KeyboardEvent, { state, actions }: Pick<Media, 'state' | 'actions'>, extra?: Record<string, () => void>) {
  if (event.ctrlKey || event.metaKey || event.altKey) return
  const control = (event.target as HTMLElement).closest('input, select, button')
  const key = event.key.toLowerCase()
  if (control && !['k', 'm', 'f', 'c'].includes(key)) return
  if (control?.tagName === 'SELECT') return
  const map: Record<string, () => void> = {
    ' ': actions.toggle,
    k: actions.toggle,
    m: actions.mute,
    arrowleft: () => actions.seek(state.time - SEEK_SECONDS),
    arrowright: () => actions.seek(state.time + SEEK_SECONDS),
    arrowup: () => actions.volume(state.volume + 0.1),
    arrowdown: () => actions.volume(state.volume - 0.1),
    ...extra,
  }
  const run = map[key]
  if (!run) return
  event.preventDefault()
  run()
}

function Controls({ state, actions, children }: Pick<Media, 'state' | 'actions'> & { children?: React.ReactNode }) {
  const { t } = useI18n()
  return (
    <div className="player__controls">
      <Button type="button" variant="ghost" size="icon-sm" aria-label={t(state.playing ? 'kit.player.pause' : 'kit.player.play')} onClick={actions.toggle}>
        {state.playing ? <PauseIcon /> : <PlayIcon />}
      </Button>
      <input
        type="range"
        className="range-input player__seek"
        min={0}
        max={state.duration || 1}
        step={0.1}
        value={Math.min(state.time, state.duration || 1)}
        disabled={!state.duration}
        aria-label={t('kit.player.seek')}
        aria-valuetext={t('kit.player.position', { time: clock(state.time), total: clock(state.duration) })}
        onChange={(event) => actions.seek(Number(event.target.value))}
      />
      <span className="player__time tabular">
        {clock(state.time)} / {clock(state.duration)}
      </span>
      <Button type="button" variant="ghost" size="icon-sm" aria-label={t(state.muted ? 'kit.player.unmute' : 'kit.player.mute')} onClick={actions.mute}>
        {state.muted ? <VolumeXIcon /> : <Volume2Icon />}
      </Button>
      <input
        type="range"
        className="range-input player__volume"
        min={0}
        max={1}
        step={0.05}
        value={state.muted ? 0 : state.volume}
        aria-label={t('kit.player.volume')}
        aria-valuetext={`${Math.round((state.muted ? 0 : state.volume) * 100)}%`}
        onChange={(event) => actions.volume(Number(event.target.value))}
      />
      <NativeSelect size="sm" aria-label={t('kit.player.rate')} value={state.rate} onChange={(event) => actions.rate(Number(event.target.value))}>
        {RATES.map((rate) => (
          <NativeSelectOption key={rate} value={rate}>
            {rate}×
          </NativeSelectOption>
        ))}
      </NativeSelect>
      {children}
    </div>
  )
}

export type CaptionTrack = { src: string; srcLang: string; label: string }

/** 视频播放器：字幕、倍速、画中画、全屏，F 全屏、C 字幕。不自动播放 */
export function VideoPlayer({ src, title, poster, captions }: { src: string; title: string; poster?: string; captions?: CaptionTrack }) {
  const { t } = useI18n()
  const root = useRef<HTMLDivElement>(null)
  const { ref, state, actions } = useMedia<HTMLVideoElement>()
  const [fullscreen, setFullscreen] = useState(false)
  const [captionsOn, setCaptionsOn] = useState(false)
  // 能力检测放在挂载后：服务端没有 document，直接在渲染时判断会造成 hydration 不一致
  const [support, setSupport] = useState({ pip: false, fullscreen: false })

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSupport({ pip: document.pictureInPictureEnabled === true, fullscreen: document.fullscreenEnabled === true })
    const onChange = () => setFullscreen(document.fullscreenElement === root.current)
    document.addEventListener('fullscreenchange', onChange)
    return () => document.removeEventListener('fullscreenchange', onChange)
  }, [])

  const toggleFullscreen = () => {
    if (document.fullscreenElement) void document.exitFullscreen()
    // 全屏整个播放器而不是 video，自定义控制条与字幕按钮才会一起保留
    else void root.current?.requestFullscreen?.().catch(() => undefined)
  }
  const togglePip = () => {
    if (document.pictureInPictureElement) void document.exitPictureInPicture()
    else void ref.current?.requestPictureInPicture?.().catch(() => undefined)
  }
  const toggleCaptions = () => {
    actions.captions(!captionsOn)
    setCaptionsOn(!captionsOn)
  }

  return (
    <div
      ref={root}
      role="region"
      aria-label={title}
      tabIndex={0}
      className="player player--video"
      onKeyDown={(event) => handleKeys(event, { state, actions }, { ...(support.fullscreen ? { f: toggleFullscreen } : {}), ...(captions ? { c: toggleCaptions } : {}) })}
    >
      <div className="player__screen">
        <video ref={ref} src={src} poster={poster} preload="metadata" playsInline className="player__video" onClick={actions.toggle}>
          {captions ? <track kind="captions" src={captions.src} srcLang={captions.srcLang} label={captions.label} /> : null}
        </video>
        {state.failed ? (
          <p role="alert" className="player__error">
            {t('kit.player.failed')}
          </p>
        ) : null}
        {state.waiting && !state.failed ? <span className="player__waiting" role="status" aria-label={t('common.loading')} /> : null}
      </div>
      <Controls state={state} actions={actions}>
        {captions ? (
          <Button type="button" variant={captionsOn ? 'secondary' : 'ghost'} size="icon-sm" aria-label={t('kit.player.captions')} aria-pressed={captionsOn} onClick={toggleCaptions}>
            <CaptionsIcon />
          </Button>
        ) : null}
        {support.pip ? (
          <Button type="button" variant="ghost" size="icon-sm" aria-label={t('kit.player.pip')} disabled={!state.duration} onClick={togglePip}>
            <PictureInPicture2Icon />
          </Button>
        ) : null}
        {support.fullscreen ? (
          <Button type="button" variant="ghost" size="icon-sm" aria-label={t(fullscreen ? 'kit.player.exitFullscreen' : 'kit.player.fullscreen')} onClick={toggleFullscreen}>
            {fullscreen ? <MinimizeIcon /> : <MaximizeIcon />}
          </Button>
        ) : null}
      </Controls>
    </div>
  )
}

/** 音频播放器：与视频共用同一套控制条与快捷键 */
export function AudioPlayer({ src, title, description }: { src: string; title: string; description?: string }) {
  const { t } = useI18n()
  const { ref, state, actions } = useMedia<HTMLAudioElement>()
  return (
    <div role="region" aria-label={title} tabIndex={0} className="player player--audio" onKeyDown={(event) => handleKeys(event, { state, actions })}>
      <audio ref={ref} src={src} preload="metadata" />
      <div className="player__meta">
        <p className="player__title">{title}</p>
        {description ? <p className="player__desc">{description}</p> : null}
      </div>
      <Controls state={state} actions={actions} />
      {state.failed ? (
        <p role="alert" className="player__audio-error">
          {t('kit.player.failed')}
        </p>
      ) : null}
    </div>
  )
}
