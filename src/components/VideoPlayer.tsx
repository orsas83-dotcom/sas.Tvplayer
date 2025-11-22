import { useEffect, useRef } from 'react'
import videojs from 'video.js'
import 'video.js/dist/video-js.css'
import type Player from 'video.js/dist/types/player'

interface VideoPlayerProps {
  src: string
  poster?: string
  onReady?: (player: Player) => void
}

export default function VideoPlayer({ src, poster, onReady }: VideoPlayerProps) {
  const videoRef = useRef<HTMLDivElement>(null)
  const playerRef = useRef<Player | null>(null)

  useEffect(() => {
    if (!playerRef.current && videoRef.current) {
      const videoElement = document.createElement('video-js')
      videoElement.classList.add('vjs-big-play-centered')
      videoRef.current.appendChild(videoElement)

      const player = videojs(videoElement, {
        controls: true,
        responsive: true,
        fluid: true,
        preload: 'auto',
        poster: poster,
        sources: [{
          src: src,
          type: 'application/x-mpegURL'
        }]
      })

      playerRef.current = player

      player.ready(() => {
        if (onReady) {
          onReady(player)
        }
      })
    }
  }, [])

  useEffect(() => {
    const player = playerRef.current

    return () => {
      if (player && !player.isDisposed()) {
        player.dispose()
        playerRef.current = null
      }
    }
  }, [])

  useEffect(() => {
    if (playerRef.current) {
      playerRef.current.src({
        src: src,
        type: 'application/x-mpegURL'
      })
    }
  }, [src])

  return (
    <div data-vjs-player>
      <div ref={videoRef} />
    </div>
  )
}
