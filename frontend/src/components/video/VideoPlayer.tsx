import React, { useState, useRef, useEffect, useCallback } from 'react';
import { 
  Play, 
  Pause, 
  Loader2, 
  AlertCircle,
  RefreshCw,
  Sparkles
} from 'lucide-react';

interface VideoPlayerProps {
  src?: string;
  className?: string;
  title?: string;
  subtitle?: string;
  embedded?: boolean;
}

const formatTime = (seconds: number): string => {
  if (isNaN(seconds) || seconds < 0) return '00:00';
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
};

export const VideoPlayer: React.FC<VideoPlayerProps> = ({
  src = '/assets/demo.mp4',
  className = '',
  title = 'Platform Walkthrough & Operations Demo',
  subtitle = '58-second overview of complaint intake, automated ward dispatch, and photo verification.',
  embedded = false
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const timelineRef = useRef<HTMLDivElement>(null);
  const controlsTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Playback state
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(58); // fallback from specification
  const [bufferedEnd, setBufferedEnd] = useState(0);

  // UI / Buffer / Error state
  const [isLoading, setIsLoading] = useState(true);
  const [isBuffering, setIsBuffering] = useState(false);
  const [hasError, setHasError] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [controlsVisible, setControlsVisible] = useState(true);
  const [isHoveringTimeline, setIsHoveringTimeline] = useState(false);
  const [hoverTime, setHoverTime] = useState(0);
  const [hoverPosition, setHoverPosition] = useState(0);

  // Display duration normalized for demo.mp4 (58 seconds as specified)
  const displayDuration = (duration >= 55 && duration <= 59) ? 58 : (duration || 58);

  // Auto-hide controls timer
  const resetControlsTimeout = useCallback(() => {
    setControlsVisible(true);
    if (controlsTimeoutRef.current) {
      clearTimeout(controlsTimeoutRef.current);
    }
    // Only auto-hide if playing and not hovering timeline
    if (isPlaying) {
      controlsTimeoutRef.current = setTimeout(() => {
        setControlsVisible(false);
      }, 3500);
    }
  }, [isPlaying]);

  const handleMouseMove = () => {
    resetControlsTimeout();
  };

  const handleMouseLeave = () => {
    if (isPlaying && !isHoveringTimeline) {
      setControlsVisible(false);
    }
  };

  // Play / Pause toggle
  const togglePlay = useCallback(() => {
    if (!videoRef.current) return;
    if (hasError) {
      retryLoad();
      return;
    }

    if (videoRef.current.paused || videoRef.current.ended) {
      // Ensure muted state
      videoRef.current.muted = true;
      videoRef.current.volume = 0;
      videoRef.current.play().then(() => {
        setIsPlaying(true);
      }).catch((err) => {
        console.warn('[VideoPlayer] Play interrupted or blocked:', err);
      });
    } else {
      videoRef.current.pause();
      setIsPlaying(false);
      setControlsVisible(true);
    }
  }, [hasError]);

  // Timeline seek handler
  const handleSeek = (newTime: number) => {
    const clamped = Math.max(0, Math.min(displayDuration, newTime));
    setCurrentTime(clamped);
    if (videoRef.current) {
      const actualTarget = duration > 0 ? (clamped / displayDuration) * duration : clamped;
      videoRef.current.currentTime = actualTarget;
    }
  };

  const handleTimelineClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!timelineRef.current) return;
    const rect = timelineRef.current.getBoundingClientRect();
    const clickPos = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const targetTime = clickPos * displayDuration;
    handleSeek(targetTime);
  };

  const handleTimelineMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!timelineRef.current) return;
    const rect = timelineRef.current.getBoundingClientRect();
    const hoverPos = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    setHoverPosition(hoverPos * 100);
    setHoverTime(hoverPos * displayDuration);
    setIsHoveringTimeline(true);
  };

  const handleTimelineMouseLeave = () => {
    setIsHoveringTimeline(false);
  };

  // Error retry
  const retryLoad = () => {
    if (!videoRef.current) return;
    setHasError(false);
    setIsLoading(true);
    videoRef.current.muted = true;
    videoRef.current.volume = 0;
    videoRef.current.load();
    videoRef.current.play().then(() => {
      setIsPlaying(true);
    }).catch(() => {
      // Autoplay might be restricted before user gesture
    });
  };

  // Video event listeners & enforce mute
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    // Permanently enforce muted state
    video.muted = true;
    video.volume = 0;

    const onLoadedMetadata = () => {
      if (video.duration && !isNaN(video.duration) && video.duration !== Infinity) {
        setDuration(video.duration);
      }
      video.muted = true;
      video.volume = 0;
      setIsLoading(false);
      setHasError(false);
    };

    const onTimeUpdate = () => {
      const maxDur = (video.duration >= 55 && video.duration <= 59) ? 58 : (video.duration || 58);
      const scaledTime = video.duration > 0 ? (video.currentTime / video.duration) * maxDur : video.currentTime;
      setCurrentTime(scaledTime);

      if (video.buffered.length > 0) {
        try {
          const end = video.buffered.end(video.buffered.length - 1);
          const scaledEnd = video.duration > 0 ? (end / video.duration) * maxDur : end;
          setBufferedEnd(scaledEnd);
        } catch {
          // ignore
        }
      }
    };

    const onProgress = () => {
      if (video.buffered.length > 0) {
        try {
          const maxDur = (video.duration >= 55 && video.duration <= 59) ? 58 : (video.duration || 58);
          const end = video.buffered.end(video.buffered.length - 1);
          const scaledEnd = video.duration > 0 ? (end / video.duration) * maxDur : end;
          setBufferedEnd(scaledEnd);
        } catch {
          // ignore
        }
      }
    };

    const onWaiting = () => {
      setIsBuffering(true);
    };

    const onPlaying = () => {
      video.muted = true;
      video.volume = 0;
      setIsPlaying(true);
      setIsBuffering(false);
      setIsLoading(false);
    };

    const onPause = () => {
      setIsPlaying(false);
      setControlsVisible(true);
    };

    const onEnded = () => {
      setIsPlaying(false);
      setControlsVisible(true);
    };

    const onError = () => {
      setIsLoading(false);
      setIsBuffering(false);
      setHasError(true);
      const code = video.error ? video.error.code : 0;
      let msg = 'Failed to load video stream.';
      if (code === 2) msg = 'Network error while downloading the video.';
      else if (code === 3) msg = 'Video playback was aborted or corrupted.';
      else if (code === 4) msg = 'Video format or file is unsupported.';
      setErrorMessage(msg);
    };

    video.addEventListener('loadedmetadata', onLoadedMetadata);
    video.addEventListener('timeupdate', onTimeUpdate);
    video.addEventListener('progress', onProgress);
    video.addEventListener('waiting', onWaiting);
    video.addEventListener('playing', onPlaying);
    video.addEventListener('pause', onPause);
    video.addEventListener('ended', onEnded);
    video.addEventListener('error', onError);

    return () => {
      video.removeEventListener('loadedmetadata', onLoadedMetadata);
      video.removeEventListener('timeupdate', onTimeUpdate);
      video.removeEventListener('progress', onProgress);
      video.removeEventListener('waiting', onWaiting);
      video.removeEventListener('playing', onPlaying);
      video.removeEventListener('pause', onPause);
      video.removeEventListener('ended', onEnded);
      video.removeEventListener('error', onError);
    };
  }, []);

  // Keyboard navigation shortcuts when focused
  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    switch (e.key.toLowerCase()) {
      case ' ':
      case 'k':
        e.preventDefault();
        togglePlay();
        break;
      case 'arrowleft':
        e.preventDefault();
        handleSeek(currentTime - 5);
        break;
      case 'arrowright':
        e.preventDefault();
        handleSeek(currentTime + 5);
        break;
      default:
        break;
    }
    resetControlsTimeout();
  };

  const progressPercent = displayDuration > 0 ? (currentTime / displayDuration) * 100 : 0;
  const bufferedPercent = displayDuration > 0 ? (bufferedEnd / displayDuration) * 100 : 0;

  // The core video screen element
  const videoScreen = (
    <div
      ref={containerRef}
      tabIndex={0}
      onKeyDown={handleKeyDown}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      onClick={resetControlsTimeout}
      aria-label="CivicFix Operations Video Player"
      className={`group relative w-full aspect-video bg-[#0F172A] rounded-2xl sm:rounded-3xl overflow-hidden border border-[#D5E0E2] shadow-[0_16px_40px_-10px_rgba(22,38,35,0.12)] hover:shadow-[0_20px_48px_-10px_rgba(22,38,35,0.16)] transition-shadow duration-300 select-none outline-none focus-visible:ring-2 focus-visible:ring-[#295255] ${className}`}
    >
      {/* Native HTML5 Video Element - muted permanently */}
      <video
        ref={videoRef}
        src={src}
        preload="metadata"
        playsInline
        muted
        onClick={togglePlay}
        className="w-full h-full object-contain cursor-pointer"
      >
        <source src={src} type="video/mp4" />
        Your browser does not support the video tag.
      </video>

      {/* Loading / Buffering Spinner Overlay */}
      {(isLoading || isBuffering) && !hasError && (
        <div className="absolute inset-0 pointer-events-none flex flex-col items-center justify-center bg-[#0F172A]/50 backdrop-blur-xs transition-opacity z-10">
          <Loader2 className="w-10 h-10 text-[#295255] animate-spin" />
          <span className="text-white text-xs font-semibold mt-2.5 tracking-wider uppercase">
            {isLoading ? 'Loading Walkthrough...' : 'Buffering...'}
          </span>
        </div>
      )}

      {/* Playback Error Overlay */}
      {hasError && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#162623]/95 p-6 text-center text-white z-30">
          <div className="w-12 h-12 rounded-full bg-red-500/20 text-red-400 flex items-center justify-center mb-3">
            <AlertCircle className="w-7 h-7" />
          </div>
          <h4 className="text-base font-bold">Unable to load demonstration video</h4>
          <p className="text-xs text-[#F0F5F7]/80 mt-1 max-w-sm mb-4">
            {errorMessage || 'The video file could not be accessed at /assets/demo.mp4.'}
          </p>
          <button
            type="button"
            onClick={retryLoad}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#295255] hover:bg-[#1e3e40] text-white text-xs font-bold shadow-md transition-all active:scale-95 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Retry Playback</span>
          </button>
        </div>
      )}

      {/* Center Play Button Overlay (Appears when paused) */}
      {!isPlaying && !isLoading && !hasError && (
        <div 
          onClick={togglePlay}
          className="absolute inset-0 flex items-center justify-center cursor-pointer bg-black/20 hover:bg-black/10 transition-all z-10"
        >
          <button
            type="button"
            aria-label="Play video"
            data-testid="center-play-btn"
            className="w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-[#295255] hover:bg-[#1e3e40] text-white flex items-center justify-center shadow-[0_8px_24px_rgba(41,82,85,0.5)] transform transition-transform hover:scale-108 active:scale-95 ring-4 ring-white/30 backdrop-blur-xs cursor-pointer"
          >
            <Play className="w-6 h-6 sm:w-7 sm:h-7 ml-0.5 text-white fill-white" />
          </button>
        </div>
      )}

      {/* CUSTOM CONTROLS OVERLAY (Seek Bar only at the bottom) */}
      <div
        className="absolute bottom-0 inset-x-0 z-20 pointer-events-auto"
        style={{
          background: 'linear-gradient(to top, rgba(22, 38, 35, 0.75) 0%, rgba(22, 38, 35, 0.2) 60%, transparent 100%)',
        }}
      >
        <div className="px-3 py-2 sm:px-4 sm:py-3">
          
          {/* TIMELINE (Seekable progress bar with buffered range and hover tooltip) */}
          <div 
            ref={timelineRef}
            onClick={handleTimelineClick}
            onMouseMove={handleTimelineMouseMove}
            onMouseLeave={handleTimelineMouseLeave}
            className="relative w-full h-5 flex items-center cursor-pointer group/timeline py-1"
            aria-label="Timeline progress bar"
          >
            {/* Background track */}
            <div className="w-full h-1.5 group-hover/timeline:h-2 bg-white/20 rounded-full relative overflow-hidden transition-all duration-150">
              {/* Buffered Progress Bar */}
              <div 
                className="absolute inset-y-0 left-0 bg-white/35 rounded-full transition-all duration-200"
                style={{ width: `${Math.min(100, bufferedPercent)}%` }}
              />
              {/* Played Progress Bar */}
              <div 
                className="absolute inset-y-0 left-0 bg-gradient-to-r from-[#295255] to-[#577877] rounded-full"
                style={{ width: `${Math.min(100, progressPercent)}%` }}
              />
            </div>

            {/* Scrubber Thumb */}
            <div 
              className="absolute w-3.5 h-3.5 rounded-full bg-white shadow-md border-2 border-[#295255] -translate-x-1/2 pointer-events-none transform transition-transform group-hover/timeline:scale-125"
              style={{ left: `${Math.min(100, Math.max(0, progressPercent))}%` }}
            />

            {/* Accessible native range input overlay */}
            <input
              type="range"
              min="0"
              max={displayDuration}
              step="0.1"
              value={currentTime}
              onChange={(e) => handleSeek(parseFloat(e.target.value))}
              onInput={(e) => handleSeek(parseFloat((e.target as HTMLInputElement).value))}
              aria-label="Timeline"
              data-testid="timeline-slider"
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
            />

            {/* Hover Time Tooltip */}
            {isHoveringTimeline && (
              <div 
                className="absolute -top-7 -translate-x-1/2 bg-[#162623] text-white text-[11px] font-bold px-2 py-0.5 rounded shadow-lg pointer-events-none border border-white/10 whitespace-nowrap z-30"
                style={{ left: `${hoverPosition}%` }}
              >
                {formatTime(hoverTime)}
              </div>
            )}
          </div>

        </div>
      </div>

    </div>
  );

  // If embedded (e.g. inside the Hero card), return the video screen directly
  if (embedded) {
    return videoScreen;
  }

  // Standalone mode with full card wrapper
  return (
    <div className={`w-full max-w-5xl mx-auto ${className}`}>
      <div className="rounded-3xl border border-[#D5E0E2] bg-[#FFFFFF] shadow-[0_12px_36px_-6px_rgba(22,38,35,0.08)] p-5 sm:p-7 lg:p-8 transition-all">
        {/* Header Strip */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-5 pb-4 border-b border-[#D5E0E2]">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#295255]/10 border border-[#295255]/20 text-[#295255] text-[11px] font-bold uppercase tracking-wider">
              <Sparkles className="w-3.5 h-3.5 text-[#295255]" />
              <span>Interactive Platform Tour</span>
            </div>
            <h3 className="text-2xl sm:text-3xl font-extrabold text-[#162623] tracking-tight leading-tight">
              {title}
            </h3>
            <p className="text-xs sm:text-sm text-[#577877] leading-relaxed max-w-2xl">
              {subtitle}
            </p>
          </div>
        </div>

        {videoScreen}
      </div>
    </div>
  );
};

export default VideoPlayer;
