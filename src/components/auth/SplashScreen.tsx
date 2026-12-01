import React, { useEffect, useRef, useState } from 'react';
import { cn } from '../../lib/utils';

// Exact letter vector paths extracted from sdlclogo.svg ("Komerce SDLC")
const SDLC_LETTER_PATHS: { key: string; d: string; isAccent?: boolean }[] = [
  {
    key: 'K',
    d: 'M24.924 16V5.57H27.094V10.792L26.492 10.582L30.664 5.57H33.38L29.25 10.554L29.376 9.014L33.464 16H30.93L28.382 11.59L27.094 13.144V16H24.924Z',
  },
  {
    key: 'o',
    d: 'M37.9019 16.168C37.1459 16.168 36.4552 15.9953 35.8299 15.65C35.2139 15.3047 34.7192 14.8333 34.3459 14.236C33.9819 13.6293 33.7999 12.9433 33.7999 12.178C33.7999 11.4033 33.9819 10.7173 34.3459 10.12C34.7192 9.52267 35.2139 9.05133 35.8299 8.706C36.4552 8.36067 37.1459 8.188 37.9019 8.188C38.6579 8.188 39.3439 8.36067 39.9599 8.706C40.5759 9.05133 41.0659 9.52267 41.4299 10.12C41.8032 10.7173 41.9899 11.4033 41.9899 12.178C41.9899 12.9433 41.8032 13.6293 41.4299 14.236C41.0659 14.8333 40.5759 15.3047 39.9599 15.65C39.3439 15.9953 38.6579 16.168 37.9019 16.168ZM37.9019 14.278C38.2846 14.278 38.6159 14.1893 38.8959 14.012C39.1852 13.8347 39.4092 13.5873 39.5679 13.27C39.7359 12.9527 39.8199 12.5887 39.8199 12.178C39.8199 11.7673 39.7359 11.408 39.5679 11.1C39.4092 10.7827 39.1852 10.5353 38.8959 10.358C38.6159 10.1713 38.2846 10.078 37.9019 10.078C37.5192 10.078 37.1832 10.1713 36.8939 10.358C36.6046 10.5353 36.3759 10.7827 36.2079 11.1C36.0492 11.408 35.9699 11.7673 35.9699 12.178C35.9699 12.5887 36.0492 12.9527 36.2079 13.27C36.3759 13.5873 36.6046 13.8347 36.8939 14.012C37.1832 14.1893 37.5192 14.278 37.9019 14.278Z',
  },
  {
    key: 'm',
    d: 'M43.227 16V8.356H45.187V10.218L44.977 9.91C45.089 9.322 45.3597 8.888 45.789 8.608C46.2184 8.328 46.7317 8.188 47.329 8.188C47.9637 8.188 48.519 8.35133 48.995 8.678C49.4804 8.99533 49.7837 9.42467 49.905 9.966L49.303 10.022C49.555 9.39667 49.9144 8.93467 50.381 8.636C50.8477 8.33733 51.3937 8.188 52.019 8.188C52.5697 8.188 53.055 8.30933 53.475 8.552C53.9044 8.79467 54.2404 9.13533 54.483 9.574C54.7257 10.0033 54.847 10.5073 54.847 11.086V16H52.747V11.534C52.747 11.2353 52.691 10.9787 52.579 10.764C52.4764 10.5493 52.327 10.3813 52.131 10.26C51.935 10.1387 51.697 10.078 51.417 10.078C51.1464 10.078 50.9084 10.1387 50.703 10.26C50.507 10.3813 50.353 10.5493 50.241 10.764C50.1384 10.9787 50.087 11.2353 50.087 11.534V16H47.987V11.534C47.987 11.2353 47.931 10.9787 47.819 10.764C47.7164 10.5493 47.567 10.3813 47.371 10.26C47.175 10.1387 46.937 10.078 46.657 10.078C46.3864 10.078 46.1484 10.1387 45.943 10.26C45.747 10.3813 45.593 10.5493 45.481 10.764C45.3784 10.9787 45.327 11.2353 45.327 11.534V16H43.227Z',
  },
  {
    key: 'e1',
    d: 'M59.911 16.168C59.099 16.168 58.3943 15.9907 57.797 15.636C57.1996 15.272 56.7377 14.7867 56.411 14.18C56.0843 13.5733 55.921 12.9013 55.921 12.164C55.921 11.3987 56.089 10.7173 56.425 10.12C56.7703 9.52267 57.2323 9.05133 57.811 8.706C58.3897 8.36067 59.043 8.188 59.771 8.188C60.3777 8.188 60.9143 8.286 61.381 8.482C61.8477 8.66867 62.2397 8.93467 62.557 9.28C62.8837 9.62533 63.131 10.0267 63.299 10.484C63.467 10.932 63.551 11.422 63.551 11.954C63.551 12.1033 63.5417 12.2527 63.523 12.402C63.5137 12.542 63.4903 12.6633 63.453 12.766H57.727V11.226H62.263L61.269 11.954C61.3623 11.5527 61.3577 11.198 61.255 10.89C61.1523 10.5727 60.9703 10.3253 60.709 10.148C60.457 9.96133 60.1443 9.868 59.771 9.868C59.407 9.868 59.0943 9.95667 58.833 10.134C58.5717 10.3113 58.3757 10.5727 58.245 10.918C58.1143 11.2633 58.063 11.6833 58.091 12.178C58.0536 12.6073 58.105 12.9853 58.245 13.312C58.385 13.6387 58.5997 13.8953 58.889 14.082C59.1783 14.2593 59.5283 14.348 59.939 14.348C60.3123 14.348 60.6297 14.2733 60.891 14.124C61.1617 13.9747 61.3717 13.7693 61.521 13.508L63.201 14.306C63.0517 14.6793 62.8137 15.006 62.487 15.286C62.1697 15.566 61.7917 15.7853 61.353 15.944C60.9143 16.0933 60.4337 16.168 59.911 16.168Z',
  },
  {
    key: 'r',
    d: 'M64.7876 16V8.356H66.7476V10.19L66.6076 9.924C66.7756 9.28 67.0509 8.846 67.4336 8.622C67.8256 8.38867 68.2876 8.272 68.8196 8.272H69.2676V10.092H68.6096C68.0962 10.092 67.6809 10.2507 67.3636 10.568C67.0462 10.876 66.8876 11.3147 66.8876 11.884V16H64.7876Z',
  },
  {
    key: 'c',
    d: 'M73.94 16.168C73.1746 16.168 72.484 15.9953 71.868 15.65C71.2613 15.2953 70.776 14.8147 70.412 14.208C70.0573 13.6013 69.88 12.92 69.88 12.164C69.88 11.408 70.0573 10.7313 70.412 10.134C70.7666 9.52733 71.252 9.05133 71.868 8.706C72.484 8.36067 73.1746 8.188 73.94 8.188C74.5093 8.188 75.0366 8.286 75.522 8.482C76.0073 8.678 76.4226 8.95333 76.768 9.308C77.1133 9.65333 77.3606 10.064 77.51 10.54L75.69 11.324C75.5593 10.9413 75.3353 10.638 75.018 10.414C74.71 10.19 74.3506 10.078 73.94 10.078C73.576 10.078 73.2493 10.1667 72.96 10.344C72.68 10.5213 72.456 10.7687 72.288 11.086C72.1293 11.4033 72.05 11.7673 72.05 12.178C72.05 12.5887 72.1293 12.9527 72.288 13.27C72.456 13.5873 72.68 13.8347 72.96 14.012C73.2493 14.1893 73.576 14.278 73.94 14.278C74.36 14.278 74.724 14.166 75.032 13.942C75.34 13.718 75.5593 13.4147 75.69 13.032L77.51 13.83C77.37 14.278 77.1273 14.6793 76.782 15.034C76.4366 15.3887 76.0213 15.6687 75.536 15.874C75.0506 16.07 74.5186 16.168 73.94 16.168Z',
  },
  {
    key: 'e2',
    d: 'M82.4286 16.168C81.6166 16.168 80.9119 15.9907 80.3146 15.636C79.7172 15.272 79.2552 14.7867 78.9286 14.18C78.6019 13.5733 78.4386 12.9013 78.4386 12.164C78.4386 11.3987 78.6066 10.7173 78.9426 10.12C79.2879 9.52267 79.7499 9.05133 80.3286 8.706C80.9072 8.36067 81.5606 8.188 82.2886 8.188C82.8952 8.188 83.4319 8.286 83.8986 8.482C84.3652 8.66867 84.7572 8.93467 85.0746 9.28C85.4012 9.62533 85.6486 10.0267 85.8166 10.484C85.9846 10.932 86.0686 11.422 86.0686 11.954C86.0686 12.1033 86.0592 12.2527 86.0406 12.402C86.0312 12.542 86.0079 12.6633 85.9706 12.766H80.2446V11.226H84.7806L83.7866 11.954C83.8799 11.5527 83.8752 11.198 83.7726 10.89C83.6699 10.5727 83.4879 10.3253 83.2266 10.148C82.9746 9.96133 82.6619 9.868 82.2886 9.868C81.9246 9.868 81.6119 9.95667 81.3506 10.134C81.0892 10.3113 80.8932 10.5727 80.7626 10.918C80.6319 11.2633 80.5806 11.6833 80.6086 12.178C80.5712 12.6073 80.6226 12.9853 80.7626 13.312C80.9026 13.6387 81.1172 13.8953 81.4066 14.082C81.6959 14.2593 82.0459 14.348 82.4566 14.348C82.8299 14.348 83.1472 14.2733 83.4086 14.124C83.6792 13.9747 83.8892 13.7693 84.0386 13.508L85.7186 14.306C85.5692 14.6793 85.3312 15.006 85.0046 15.286C84.6872 15.566 84.3092 15.7853 83.8706 15.944C83.4319 16.0933 82.9512 16.168 82.4286 16.168Z',
  },
  {
    key: 'S',
    isAccent: true,
    d: 'M93.7688 16.168C93.1154 16.168 92.4995 16.0513 91.9208 15.818C91.3514 15.5753 90.8568 15.2347 90.4368 14.796C90.0261 14.3573 89.7181 13.8393 89.5128 13.242L91.2908 12.444C91.5521 13.0133 91.9114 13.4613 92.3688 13.788C92.8354 14.1147 93.3488 14.278 93.9088 14.278C94.2075 14.278 94.4641 14.2313 94.6788 14.138C94.8934 14.0447 95.0614 13.9187 95.1828 13.76C95.3041 13.592 95.3648 13.396 95.3648 13.172C95.3648 12.9293 95.2901 12.724 95.1408 12.556C94.9914 12.3787 94.7581 12.2387 94.4408 12.136L92.3968 11.464C91.5661 11.1933 90.9408 10.8107 90.5208 10.316C90.1008 9.812 89.8908 9.21 89.8908 8.51C89.8908 7.894 90.0401 7.35267 90.3388 6.886C90.6468 6.41933 91.0714 6.05533 91.6128 5.794C92.1634 5.53267 92.7934 5.402 93.5028 5.402C94.1281 5.402 94.7068 5.50933 95.2388 5.724C95.7708 5.93867 96.2281 6.242 96.6108 6.634C97.0028 7.026 97.2968 7.49733 97.4928 8.048L95.7288 8.846C95.5328 8.36067 95.2388 7.98267 94.8468 7.712C94.4548 7.432 94.0068 7.292 93.5028 7.292C93.2134 7.292 92.9568 7.33867 92.7328 7.432C92.5088 7.52533 92.3361 7.66067 92.2148 7.838C92.0934 8.006 92.0328 8.202 92.0328 8.426C92.0328 8.66867 92.1121 8.88333 92.2708 9.07C92.4295 9.24733 92.6674 9.38733 92.9848 9.49L94.9868 10.134C95.8268 10.4047 96.4521 10.7827 96.8628 11.268C97.2828 11.7533 97.4928 12.346 97.4928 13.046C97.4928 13.6527 97.3341 14.194 97.0168 14.67C96.6994 15.1367 96.2608 15.5053 95.7008 15.776C95.1501 16.0373 94.5061 16.168 93.7688 16.168Z',
  },
  {
    key: 'D',
    isAccent: true,
    d: 'M99.0392 16V5.57H102.441C103.571 5.57 104.551 5.794 105.381 6.242C106.212 6.69 106.856 7.306 107.313 8.09C107.771 8.874 107.999 9.77 107.999 10.778C107.999 11.786 107.771 12.6867 107.313 13.48C106.856 14.264 106.212 14.88 105.381 15.328C104.551 15.776 103.571 16 102.441 16H99.0392ZM101.209 14.11H102.497C103.179 14.11 103.767 13.9747 104.261 13.704C104.756 13.424 105.139 13.0367 105.409 12.542C105.689 12.038 105.829 11.45 105.829 10.778C105.829 10.0967 105.689 9.50867 105.409 9.014C105.139 8.51933 104.756 8.13667 104.261 7.866C103.767 7.59533 103.179 7.46 102.497 7.46H101.209V14.11Z',
  },
  {
    key: 'L',
    isAccent: true,
    d: 'M109.389 16V5.57H111.559V14.11H115.969V16H109.389Z',
  },
  {
    key: 'C',
    isAccent: true,
    d: 'M121.728 16.168C120.981 16.168 120.286 16.0327 119.642 15.762C119.007 15.4913 118.452 15.1133 117.976 14.628C117.5 14.1427 117.126 13.5733 116.856 12.92C116.594 12.2667 116.464 11.5527 116.464 10.778C116.464 10.0033 116.594 9.28933 116.856 8.636C117.117 7.97333 117.486 7.404 117.962 6.928C118.438 6.44267 118.993 6.06933 119.628 5.808C120.272 5.53733 120.972 5.402 121.728 5.402C122.484 5.402 123.16 5.528 123.758 5.78C124.364 6.032 124.878 6.368 125.298 6.788C125.718 7.208 126.016 7.67467 126.194 8.188L124.276 9.112C124.098 8.608 123.786 8.19267 123.338 7.866C122.899 7.53 122.362 7.362 121.728 7.362C121.112 7.362 120.57 7.50667 120.104 7.796C119.637 8.08533 119.273 8.48667 119.012 9C118.76 9.504 118.634 10.0967 118.634 10.778C118.634 11.4593 118.76 12.0567 119.012 12.57C119.273 13.0833 119.637 13.4847 120.104 13.774C120.57 14.0633 121.112 14.208 121.728 14.208C122.362 14.208 122.899 14.0447 123.338 13.718C123.786 13.382 124.098 12.962 124.276 12.458L126.194 13.382C126.016 13.8953 125.718 14.362 125.298 14.782C124.878 15.202 124.364 15.538 123.758 15.79C123.16 16.042 122.484 16.168 121.728 16.168Z',
  },
];

export function SplashScreen({
  onStartExit,
  onComplete,
}: {
  onStartExit?: () => void;
  onComplete: () => void;
}) {
  const [exiting, setExiting] = useState(false);
  const exitedRef = useRef(false);
  const completedRef = useRef(false);
  const onStartExitRef = useRef(onStartExit);
  const onCompleteRef = useRef(onComplete);

  onStartExitRef.current = onStartExit;
  onCompleteRef.current = onComplete;

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      onStartExitRef.current?.();
      onCompleteRef.current();
      return;
    }

    let skipDoneTimer: number | undefined;

    const finish = () => {
      if (completedRef.current) return;
      completedRef.current = true;
      onCompleteRef.current();
    };

    const triggerExit = () => {
      if (exitedRef.current) return;
      exitedRef.current = true;
      setExiting(true);
      onStartExitRef.current?.();
    };

    // Act 1 (Icon pen draw: 0-580ms) + Act 2 (11 letters Figma assembly: 460-1450ms) + Hold -> Curtain Slide Up
    const slideTimer = window.setTimeout(triggerExit, 1850);
    const doneTimer = window.setTimeout(finish, 2620);

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        triggerExit();
        skipDoneTimer = window.setTimeout(finish, 740);
      }
    };
    window.addEventListener('keydown', onKey);

    return () => {
      window.clearTimeout(slideTimer);
      window.clearTimeout(doneTimer);
      if (skipDoneTimer !== undefined) window.clearTimeout(skipDoneTimer);
      window.removeEventListener('keydown', onKey);
    };
  }, []);

  const handleSkip = () => {
    if (exiting || exitedRef.current) return;
    exitedRef.current = true;
    setExiting(true);
    onStartExitRef.current?.();
    window.setTimeout(() => {
      if (completedRef.current) return;
      completedRef.current = true;
      onCompleteRef.current();
    }, 740);
  };

  return (
    <div
      role="presentation"
      onClick={handleSkip}
      className={cn(
        'fixed inset-0 z-[100] flex items-center justify-center bg-[var(--bg-surface)] text-[var(--label-primary)] select-none cursor-pointer overflow-hidden shadow-[0_24px_80px_rgba(0,0,0,0.18)]',
        exiting && 'animate-splash-curtain-up pointer-events-none'
      )}
    >
      {/* Subtle Architectural Figma Dot-Grid Canvas */}
      <div
        aria-hidden="true"
        className="splash-figma-grid pointer-events-none absolute inset-0 opacity-60"
      />

      {/* Soft Brand Vermilion Halo behind the emblem */}
      <div
        aria-hidden="true"
        className="animate-splash-glow pointer-events-none absolute w-[480px] h-[280px] rounded-full blur-[90px]"
        style={{
          background:
            'radial-gradient(ellipse at center, rgba(217, 67, 20, 0.16) 0%, rgba(249, 101, 40, 0.06) 45%, transparent 72%)',
        }}
      />

      {/* Center Stage (Lifts with Parallax right as the Curtain Slides Up) */}
      <div className={cn('relative z-10', exiting && 'animate-splash-logo-exit')}>
        {/* Figma Selection Frame (#0D99FF hairline + 4 handles + live dimension pill) */}
        <div
          aria-hidden="true"
          className="animate-splash-figma-box pointer-events-none absolute -inset-x-7 -inset-y-5 border border-[#0D99FF]/70"
          style={{ animationDelay: '340ms' }}
        >
          <span className="absolute -top-[4px] -left-[4px] w-[7px] h-[7px] bg-[var(--bg-surface)] border-[1.5px] border-[#0D99FF]" />
          <span className="absolute -top-[4px] -right-[4px] w-[7px] h-[7px] bg-[var(--bg-surface)] border-[1.5px] border-[#0D99FF]" />
          <span className="absolute -bottom-[4px] -left-[4px] w-[7px] h-[7px] bg-[var(--bg-surface)] border-[1.5px] border-[#0D99FF]" />
          <span className="absolute -bottom-[4px] -right-[4px] w-[7px] h-[7px] bg-[var(--bg-surface)] border-[1.5px] border-[#0D99FF]" />

          {/* Figma Frame Name Tag (top-left) */}
          <span className="absolute -top-5 left-0 text-[10px] font-medium text-[#0D99FF] tracking-tight">
            sdlclogo.svg
          </span>

          {/* Figma Live Dimension Pill (bottom-center) */}
          <span className="absolute -bottom-6 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded-[4px] bg-[#0D99FF] text-white text-[10px] font-mono-code font-medium shadow-xs whitespace-nowrap">
            223 × 20
          </span>
        </div>

        {/* Live Figma Multiplayer Cursor gliding across the letters as they appear */}
        <div
          aria-hidden="true"
          className="animate-splash-cursor pointer-events-none absolute -bottom-2 left-10 z-20 flex items-start"
          style={{ animationDelay: '380ms' }}
        >
          <svg width="15" height="17" viewBox="0 0 15 17" fill="none">
            <path
              d="M1.5 1.5L13 8.2L7.6 9.5L5.2 14.8L1.5 1.5Z"
              fill="#0D99FF"
              stroke="white"
              strokeWidth="1.4"
              strokeLinejoin="round"
            />
          </svg>
          <span className="ml-1 mt-2.5 px-1.5 py-0.5 rounded-[4px] bg-[#0D99FF] text-white text-[10px] font-semibold leading-none shadow-sm">
            Design
          </span>
        </div>

        {/* Logo Composition: Stroke-Drawn Komerce Emblem + Staggered sdlclogo.svg Letter Paths */}
        <div className="flex items-center gap-4">
          {/* Brand Vermilion Tile with Self-Drawing Komerce Mark */}
          <div
            className="animate-splash-tile w-13 h-13 sm:w-14 sm:h-14 rounded-[16px] flex items-center justify-center shadow-[0_10px_28px_rgba(217,67,20,0.28)] shrink-0"
            style={{
              background: 'linear-gradient(145deg, #F96528 0%, #D94314 58%, #BC3008 100%)',
              animationDelay: '60ms',
            }}
          >
            <svg width="34" height="34" viewBox="0 0 44 44" fill="none" aria-hidden="true">
              <path
                d="M5.5 7.5C10.5 7.5 12.5 10.5 12.5 16V36.5"
                stroke="#FFFFFF"
                strokeWidth="4.4"
                strokeLinecap="round"
                strokeLinejoin="round"
                pathLength={100}
                className="animate-splash-stroke"
                style={{ animationDelay: '180ms' }}
              />
              <path
                d="M18.5 17.5H35.5C35.5 23.8 30.8 28 24.5 28H12.5"
                stroke="#FFFFFF"
                strokeWidth="4.4"
                strokeLinecap="round"
                strokeLinejoin="round"
                pathLength={100}
                className="animate-splash-stroke"
                style={{ animationDelay: '300ms' }}
              />
              <path
                d="M24 28C29.5 28 33.2 31.4 35.5 36.5"
                stroke="#FFFFFF"
                strokeWidth="4.4"
                strokeLinecap="round"
                strokeLinejoin="round"
                pathLength={100}
                className="animate-splash-stroke"
                style={{ animationDelay: '410ms' }}
              />
              <circle
                cx="21"
                cy="10.5"
                r="2.8"
                fill="#FFFFFF"
                className="animate-splash-dot"
                style={{ animationDelay: '470ms' }}
              />
              <circle
                cx="33.5"
                cy="10.5"
                r="2.8"
                fill="#FFFFFF"
                className="animate-splash-dot"
                style={{ animationDelay: '540ms' }}
              />
            </svg>
          </div>

          {/* Staggered Vector Wordmark ("Komerce SDLC" from sdlclogo.svg) */}
          <svg
            viewBox="24 4.5 104 13"
            className="h-9 sm:h-11 w-auto overflow-visible"
            fill="none"
            aria-label="Komerce SDLC"
          >
            {SDLC_LETTER_PATHS.map((letter, idx) => (
              <path
                key={letter.key}
                d={letter.d}
                fill={letter.isAccent ? '#D94314' : 'currentColor'}
                className="animate-splash-letter"
                style={{ animationDelay: `${480 + idx * 62}ms` }}
              />
            ))}
          </svg>
        </div>
      </div>
    </div>
  );
}
