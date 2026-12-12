import { useEffect, useRef } from 'react';

const HERO_SRC = '/assets/video/hero1.mp4?v=20261212';
const HERO_POSTER = '/assets/video/hero1-img.jpg?v=20261212';

export default function HeroVideo() {
    const ref = useRef<HTMLVideoElement>(null);

    useEffect(() => {
        const video = ref.current;
        if (!video) {
            return;
        }

        let started = false;

        const start = () => {
            if (started) {
                return;
            }
            started = true;
            video.muted = true;
            video.defaultMuted = true;
            video.src = HERO_SRC;

            const tryPlay = () => {
                const pending = video.play();
                if (pending && typeof pending.catch === 'function') {
                    pending.catch(() => {});
                }
            };

            video.addEventListener('loadeddata', tryPlay, { once: true });
            video.load();
        };

        if (!('IntersectionObserver' in window)) {
            start();
            return;
        }

        const observer = new IntersectionObserver(
            (entries) => {
                if (entries.some((entry) => entry.isIntersecting)) {
                    start();
                    observer.disconnect();
                }
            },
            { rootMargin: '240px 0px' },
        );
        observer.observe(video);

        return () => observer.disconnect();
    }, []);

    return (
        <video
            ref={ref}
            className="hero__video"
            muted
            loop
            playsInline
            preload="none"
            poster={HERO_POSTER}
        />
    );
}
