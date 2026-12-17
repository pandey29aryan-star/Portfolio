/* ==========================================================================
   Portfolio — shared interaction logic
   --------------------------------------------------------------------------
   Deliberately small. Three jobs only:
     1. Fade the page out before following an internal link (the fade IN is
        pure CSS, so it works whether or not this file loads)
     2. Reveal project cards / images as they scroll into view
     3. Open and close the index lines (the Portfolio one in three beats)
     4. Slide the disc inside the O as the row scrolls
     5. Map the mouse position onto the card row
     6. Step the row with the arrow keys
     7. Ease the page when the wheel is used
     8. Hold the front page on the name, then bring in the index
     9. Respect prefers-reduced-motion (everything degrades to "no animation")

   Nothing here is required for the site to work — with JS disabled the pages
   render in full, they just don't animate between each other.
   ========================================================================== */

(function () {
  'use strict';

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var FADE_OUT_MS = 220; /* keep in sync with --dur-base in css/style.css */

  /* Anything that needs re-measuring when a panel opens registers here. Sizes
     are cached rather than read per event: reading scrollWidth/clientWidth in a
     pointermove handler forces a synchronous layout on every mouse report, and
     mice report far faster than the screen refreshes. */
  /* Eased page scroll, shared by the intro and by the Portfolio sequence.
     Takes its own time over it rather than leaving the duration to the
     browser's smooth-scroll. Each call supersedes any glide still running. */
  var scrollToken = 0;

  var glideToElement = function (el, duration, done) {
    var startY = window.scrollY || window.pageYOffset;
    var goal = Math.max(0, el.getBoundingClientRect().top + startY);
    var token = ++scrollToken;

    var roomFor = function (y) {
      return Math.min(y, Math.max(0, document.documentElement.scrollHeight - window.innerHeight));
    };

    if (reduceMotion) {
      window.scrollTo(0, roomFor(goal));
      if (done) done();
      return;
    }

    var root = document.documentElement;
    var previousBehavior = root.style.scrollBehavior;
    root.style.scrollBehavior = 'auto';    /* our easing, not the browser's */

    var startedAt = null;
    var step = function (now) {
      if (token !== scrollToken) {         /* superseded */
        root.style.scrollBehavior = previousBehavior;
        return;
      }
      if (startedAt === null) startedAt = now;

      var t = Math.min(1, (now - startedAt) / duration);
      /* easeInOutCubic — slow at both ends, unhurried through the middle */
      var eased = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

      /* Content below may still be expanding, so how far the page CAN scroll
         grows as we go — re-clamp every frame instead of once at the start. */
      window.scrollTo(0, startY + (roomFor(goal) - startY) * eased);

      if (t < 1) requestAnimationFrame(step);
      else {
        root.style.scrollBehavior = previousBehavior;
        if (done) done();
      }
    };
    requestAnimationFrame(step);
  };

  /* True while section 5's frame loop owns the row, so the scroll listener in
     section 4 does not paint the same thing a second time. */
  var mouseDriving = false;

  var layoutHooks = [];
  var onLayoutChange = function () {
    for (var i = 0; i < layoutHooks.length; i++) layoutHooks[i]();
  };

  /* ---------------------------------------------------------------------
     1. Page fade in / out
     The fade IN is pure CSS (see style.css section 12). This only handles the
     fade OUT, plus clearing it if the visitor comes back.
     --------------------------------------------------------------------- */

  var page = document.querySelector('.page-fade');

  /* A bfcache restore (browser back button) does not re-run this script, so the
     page would come back still wearing its fade-out class. Clear it. */
  window.addEventListener('pageshow', function () {
    if (page) page.classList.remove('is-leaving');
  });

  /* Fade out before following an internal link */
  document.addEventListener('click', function (event) {
    if (reduceMotion || !page) return;
    if (event.defaultPrevented || event.button !== 0) return;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

    var link = event.target.closest('a');
    if (!link) return;

    var href = link.getAttribute('href');
    if (!href || href.charAt(0) === '#') return;                 /* in-page jump */
    if (link.target && link.target !== '_self') return;          /* new tab */
    if (link.hasAttribute('download')) return;
    if (link.origin !== window.location.origin) return;          /* external */
    if (link.protocol !== 'http:' && link.protocol !== 'https:') return; /* mailto:, tel: */

    event.preventDefault();
    page.classList.add('is-leaving');

    window.setTimeout(function () {
      window.location.href = link.href;
    }, FADE_OUT_MS);
  });

  /* ---------------------------------------------------------------------
     2. Scroll reveal
     --------------------------------------------------------------------- */

  var revealItems = document.querySelectorAll('.reveal');

  if (!reduceMotion && revealItems.length && 'IntersectionObserver' in window) {
    /* Hide them only now, immediately before observing — so a missing or broken
       main.js can never leave content stranded off-screen. */
    document.documentElement.classList.add('reveal-on');

    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      });
    }, { rootMargin: '0px 0px -10% 0px', threshold: 0.05 });

    Array.prototype.forEach.call(revealItems, function (el) {
      observer.observe(el);
    });
  }

  /* ---------------------------------------------------------------------
     3. Index lines (home page)
     The panels are open in the CSS and closed here, so with JS off the
     content is all still readable — it just doesn't fold away.
     Only one line is open at a time.
     --------------------------------------------------------------------- */

  var lines = document.querySelectorAll('.line');

  if (lines.length) {
    document.documentElement.classList.add('accordion-on');

    /* The Portfolio line opens in three beats rather than all at once:
         1. the O widens, revealing the gear on its track
         2. the page brings the line up to the top
         3. the panel drops open and the cards rise into it
       Timings overlap slightly so it reads as one movement. */
    var BEAT_2_MS = 520;    /* panel opens and the page glides — just before the O finishes */
    var SCROLL_MS = 760;
    var BEAT_3_MS = 1180;   /* the cards rise, as the glide settles */

    var timers = [];

    var clearSequence = function () {
      for (var i = 0; i < timers.length; i++) clearTimeout(timers[i]);
      timers = [];
      scrollToken++;          /* any scroll still running gives up */
    };

    var setOpen = function (line, open, revealed, populated) {
      var toggle = line.querySelector('.line__toggle');
      var panel = line.querySelector('.line__panel');
      line.classList.toggle('is-open', open);
      line.classList.toggle('is-revealed', revealed);
      line.classList.toggle('is-populated', populated);
      if (toggle) toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      /* inert keeps collapsed content out of the tab order and off screen
         readers, which visual clipping alone does not do */
      if (panel) {
        if (revealed) panel.removeAttribute('inert');
        else panel.setAttribute('inert', '');
      }
    };

    /* Ease the page instead of jumping, and take our own time over it rather
       than leaving the duration to the browser's smooth-scroll. */
    /* Bring the line's top edge to the top of the screen. No header offset:
       the line's own top padding already clears the fixed header, and any gap
       would show the tail of the line above it through the transparent bar. */
    /* Bring the line's top edge to the top of the screen. No header offset:
       the line's own top padding already clears the fixed back link. */
    var bringToTop = function (line, duration) {
      glideToElement(line, duration);
    };

    Array.prototype.forEach.call(lines, function (line) {
      setOpen(line, false, false, false);   /* instant: .accordion-ready is not set yet */

      var toggle = line.querySelector('.line__toggle');
      if (!toggle) return;

      toggle.addEventListener('click', function () {
        var willOpen = !line.classList.contains('is-open');
        var staged = willOpen && line.hasAttribute('data-staged') && !reduceMotion;

        clearSequence();

        /* Everything else shuts immediately; the clicked line opens either
           straight away or in beats. */
        Array.prototype.forEach.call(lines, function (other) {
          if (other !== line) setOpen(other, false, false, false);
        });
        /* Beat 1: the O opens on its own. */
        setOpen(line, willOpen, willOpen && !staged, willOpen && !staged);
        onLayoutChange();

        if (!staged) return;

        /* Beat 2: the panel opens — which is also what gives the page the
           height it needs — while the line glides up to the top. */
        timers.push(window.setTimeout(function () {
          setOpen(line, true, true, false);
          onLayoutChange();
          bringToTop(line, SCROLL_MS);
        }, BEAT_2_MS));

        /* Beat 3: the cards rise into the field, one after another. */
        timers.push(window.setTimeout(function () {
          setOpen(line, true, true, true);
          onLayoutChange();
        }, BEAT_3_MS));
      });
    });

    /* Open a line from the URL hash (index.html#portfolio) or from any
       in-page link pointing at one */
    var openFromHash = function (hash) {
      if (!hash || hash.length < 2) return;
      var target;
      try {
        target = document.querySelector('.line' + hash);
      } catch (e) {
        return;                       /* not a usable selector — ignore */
      }
      if (!target) return;
      clearSequence();
      Array.prototype.forEach.call(lines, function (other) {
        setOpen(other, other === target, other === target, other === target);
      });
      onLayoutChange();
    };

    openFromHash(window.location.hash);

    /* Now that the closed state is painted, allow open/close to animate */
    requestAnimationFrame(function () {
      document.documentElement.classList.add('accordion-ready');
    });

    document.addEventListener('click', function (event) {
      var link = event.target.closest('a[href^="#"]');
      if (link) openFromHash(link.getAttribute('href'));
    });
  }

  /* ---------------------------------------------------------------------
     4. The O indicator (home page)
     Slides the gear inside the O to show how far along the card row you
     are, and turns it by the distance covered. Read-only: the O sits inside
     the toggle button, so dragging it would just close the panel. The row is
     moved with the mouse instead (section 5).

     Every measurement is cached. Painting only ever writes transforms, so a
     frame costs no layout work.
     --------------------------------------------------------------------- */

  var scroller = document.querySelector('[data-scroller]');
  var slider   = document.querySelector('[data-slider]');
  var handle   = document.querySelector('[data-slider-handle]');
  var gear     = document.querySelector('[data-slider-gear]');

  /* Filled in by section 4, used by section 5 */
  var paintIndicator = function () {};

  /* Cached geometry, refreshed only when something can actually change it */
  var metrics = { limit: 0, travel: 0, circumference: 0, reach: 0 };
  var stagedLine = document.querySelector('[data-staged]');

  /* Card width depends on --timeline-h, and the timeline's slots depend on the
     card width — so one pass can publish a card width that its own change then
     invalidates. Running it twice lets the two settle. */
  var measureTwice = function () {
    measure();
    measure();
  };

  var measure = function () {
    /* Publish the label block's height so the mustard field below it can fill
       exactly what is left of the screen instead of a whole viewport. */
    if (stagedLine) {
      var heading = stagedLine.querySelector('.line__heading');
      if (heading) {
        stagedLine.style.setProperty('--line-head-h',
          Math.round(heading.getBoundingClientRect().height) + 'px');
      }

      /* Blank space at each end of the row = one card. The card's width comes
         from its ratio and the space left on screen, so it is only knowable
         once laid out — measure it and publish it. The CSS keeps a clamp() as
         the fallback for when this never runs. */
      /* The date line's height comes out of the card height budget, so measure
         it rather than guessing — the cards shrink to whatever is left. */
      var timeline = stagedLine.querySelector('.timeline');
      if (timeline) {
        /* Its top margin counts too — getBoundingClientRect leaves margins out,
           and the card height budget has to cover the whole block. */
        var topGap = parseFloat(getComputedStyle(timeline).marginTop) || 0;
        stagedLine.style.setProperty('--timeline-h',
          Math.ceil(timeline.getBoundingClientRect().height + topGap) + 'px');
      }

      /* Measure the <li>, not the <a> inside it: the link carries the hover
         scale, and getBoundingClientRect includes transforms — a card under
         the cursor would publish a width 2.5% too wide, throwing every
         timeline slot off by a little more than the last. */
      var card = stagedLine.querySelector('.card');
      if (card) {
        var cardWidth = card.getBoundingClientRect().width;
        if (cardWidth) {
          /* Publish the card's width so a timeline slot is exactly as wide,
             which is what keeps each year under its own card. */
          stagedLine.style.setProperty('--card-w', cardWidth.toFixed(2) + 'px');

          /* Capped at a share of the screen: on a phone a card is most of the
             viewport, and a full card of lead-in would push the first one out
             of sight. On a desktop it is a full card width. */
          var reachWidth = window.innerWidth || document.documentElement.clientWidth;
          var pad = Math.min(cardWidth, reachWidth * 0.4);
          stagedLine.style.setProperty('--row-pad', Math.round(pad) + 'px');
        }
      }
    }

    if (scroller) {
      metrics.limit = Math.max(0, scroller.scrollWidth - scroller.clientWidth);
    }
    if (slider && handle) {
      var handleWidth = handle.offsetWidth;
      /* Zero while the O is still a closed disc — track and handle are the
         same size — and grows to the track's width as it widens. */
      metrics.travel = Math.max(0, slider.clientWidth - handleWidth);
      metrics.circumference = Math.PI * handleWidth;
    }
    metrics.reach = window.innerWidth || document.documentElement.clientWidth;
  };

  if (scroller && slider && handle) {
    paintIndicator = function (scrollLeft) {
      var progress = metrics.limit ? scrollLeft / metrics.limit : 0;
      var distance = progress * metrics.travel;

      /* translate3d keeps the handle on its own compositor layer */
      handle.style.transform = 'translate3d(' + distance + 'px, 0, 0)';

      /* Turn the gear by the distance it has covered, as a wheel of its own
         size would roll: one full turn per circumference travelled. */
      if (gear) {
        var angle = metrics.circumference ? (distance / metrics.circumference) * 360 : 0;
        gear.style.transform = 'rotate(' + angle + 'deg)';
      }
    };

    var scrollQueued = false;

    /* Native scrolling — wheel, trackpad, touch, keyboard. The mouse path in
       section 5 paints in its own frame, so it skips this. */
    scroller.addEventListener('scroll', function () {
      if (scrollQueued || mouseDriving) return;
      scrollQueued = true;
      requestAnimationFrame(function () {
        scrollQueued = false;
        paintIndicator(scroller.scrollLeft);
      });
    }, { passive: true });

    /* The track's width animates as the line opens and closes, so the handle's
       travel changes on every frame of that animation. Measuring only at the
       start and end would pin the handle to the left for the whole transition
       (travel is still zero there) and then teleport it into place when the
       transition ended. So follow the width while it moves. */
    var trackFrame = null;
    var trackTimer = null;

    var followTrack = function () {
      measure();
      /* If the mouse is driving, section 5 paints this frame — just keep the
         measurements fresh underneath it. */
      if (!mouseDriving) paintIndicator(scroller.scrollLeft);
      trackFrame = requestAnimationFrame(followTrack);
    };

    var settleTrack = function () {
      if (trackFrame !== null) {
        cancelAnimationFrame(trackFrame);
        trackFrame = null;
      }
      /* Clear the fallback too. Without this, the timer armed by an earlier
         toggle fires part-way through a later one and stops that animation
         dead, leaving the handle to jump when the transition finally ends. */
      if (trackTimer !== null) {
        clearTimeout(trackTimer);
        trackTimer = null;
      }
      measure();
      if (!mouseDriving) paintIndicator(scroller.scrollLeft);
      slider.classList.toggle('is-inactive', metrics.limit === 0);
    };

    slider.addEventListener('transitionend', function (event) {
      if (event.propertyName === 'width') settleTrack();
    });

    layoutHooks.push(function () {
      settleTrack();                       /* clear any run still in progress */
      trackFrame = requestAnimationFrame(followTrack);
      /* Belt and braces: transitionend does not fire if the width never
         actually changes, so make sure the follow always stops. */
      trackTimer = window.setTimeout(settleTrack, 1400);   /* must outlast --dur-open */
    });

    measureTwice();
    paintIndicator(scroller.scrollLeft);
  }

  /* ---------------------------------------------------------------------
     5. Move the row with the mouse
     The pointer's position sets the row's position:

         factor = travel / screen width
         row position = mouse x * factor

     So the far left of the screen is the first project, the far right is the
     last. Move the mouse left and the cards move right by that much,
     multiplied.

     Two things keep it smooth. Pointer events are only recorded, never acted
     on — one animation frame does all the work, so several mouse reports
     between two frames cost nothing and the row is written once per frame.
     And the row eases the last short distance to the mapped position instead
     of jumping, which smooths out the step in the pointer's own resolution
     (amplified here by the factor of about two). Stop moving and it settles
     exactly on the mapped position, so position still sets place.
     --------------------------------------------------------------------- */

  var portfolioLine = document.querySelector('#portfolio');

  if (portfolioLine && scroller) {
    var EASING = 0.25;          /* share of the remaining gap closed per frame */
    var SETTLED = 0.15;         /* px — close enough to stop the loop */

    var targetScroll = 0;
    var currentScroll = 0;
    var frame = null;

    var step = function () {
      var gap = targetScroll - currentScroll;

      if (Math.abs(gap) <= SETTLED) {
        currentScroll = targetScroll;
        scroller.scrollLeft = currentScroll;
        paintIndicator(currentScroll);
        frame = null;
        mouseDriving = false;
        return;
      }

      currentScroll += gap * EASING;
      scroller.scrollLeft = currentScroll;
      /* Painted from the same value in the same frame, so the gear can never
         trail the row by a frame the way a scroll-event handler would. */
      paintIndicator(currentScroll);
      frame = requestAnimationFrame(step);
    };

    window.addEventListener('pointermove', function (event) {
      /* The event itself says whether this is a mouse, which is the only thing
         that matters. Do NOT gate this on a (pointer: fine) media query: that
         reports the *primary* pointer, so on any machine that also has a
         touchscreen it is false and the whole feature silently dies even
         though a mouse is plugged in. */
      if (event.pointerType !== 'mouse') return;
      if (!portfolioLine.classList.contains('is-open')) return;
      if (!metrics.limit || !metrics.reach) return;   /* everything already fits */

      /* Record only — no layout reads, no scrolling, no painting here. */
      targetScroll = event.clientX * (metrics.limit / metrics.reach);

      if (frame === null) {
        currentScroll = scroller.scrollLeft;
        mouseDriving = true;
        frame = requestAnimationFrame(step);
      }
    });

    layoutHooks.push(function () {
      currentScroll = scroller.scrollLeft;
      targetScroll = currentScroll;
    });
  }

  window.addEventListener('resize', function () {
    measureTwice();
    if (scroller) paintIndicator(scroller.scrollLeft);
  });

  /* ---------------------------------------------------------------------
     6. Arrow keys through the row
     The row is focusable, so left/right step it one card at a time and
     Home/End jump to either end. Keys pressed while a card itself has focus
     bubble up to here too, so it works either way.
     --------------------------------------------------------------------- */

  if (scroller) {
    var STEP_KEYS = {
      ArrowRight: 1, ArrowLeft: -1,
      Right: 1, Left: -1            /* older key names */
    };

    scroller.addEventListener('keydown', function (event) {
      if (event.metaKey || event.ctrlKey || event.altKey) return;

      var limit = Math.max(0, scroller.scrollWidth - scroller.clientWidth);
      if (!limit) return;

      var target = null;

      if (Object.prototype.hasOwnProperty.call(STEP_KEYS, event.key)) {
        /* one card plus the gap between them */
        var card = scroller.querySelector('.card');
        var gap = parseFloat(getComputedStyle(scroller.querySelector('.card-row')).columnGap) || 0;
        var step = card ? card.getBoundingClientRect().width + gap : scroller.clientWidth * 0.8;
        target = scroller.scrollLeft + STEP_KEYS[event.key] * step;
      } else if (event.key === 'Home') {
        target = 0;
      } else if (event.key === 'End') {
        target = limit;
      } else {
        return;
      }

      event.preventDefault();          /* don't scroll the page as well */
      scroller.scrollTo({
        left: Math.min(limit, Math.max(0, target)),
        behavior: reduceMotion ? 'auto' : 'smooth'
      });
    });
  }

  /* ---------------------------------------------------------------------
     7. Smooth page scrolling
     A wheel steps the page in fixed jumps — CSS scroll-behavior does not
     change that, it only covers anchor jumps. So the wheel is taken over and
     the page eased toward a target instead.

     Left alone: touch (already has inertia), keyboard, scrollbar dragging,
     pinch-zoom, horizontal intent, and anything inside its own scrollable
     box. Switched off entirely under reduced motion, where the native,
     unanimated scroll is the right behaviour.
     --------------------------------------------------------------------- */

  if (!reduceMotion) {
    var GLIDE = 0.14;          /* share of the remaining distance per frame */
    var LINE_HEIGHT = 16;      /* for mice that report deltas in lines */

    var wantY = window.scrollY || window.pageYOffset;
    var atY = wantY;
    var scrollFrame = null;
    var root = document.documentElement;

    var maxY = function () {
      return Math.max(0, root.scrollHeight - window.innerHeight);
    };

    /* Anything else that moves the page — keyboard, scrollbar, our own
       glides — resets where we think we are. */
    window.addEventListener('scroll', function () {
      if (scrollFrame === null) {
        wantY = atY = window.scrollY || window.pageYOffset;
      }
    }, { passive: true });

    var stepPage = function () {
      var gap = wantY - atY;

      if (Math.abs(gap) < 0.5) {
        atY = wantY;
        window.scrollTo(0, atY);
        root.style.scrollBehavior = '';
        scrollFrame = null;
        return;
      }

      atY += gap * GLIDE;
      window.scrollTo(0, atY);
      scrollFrame = requestAnimationFrame(stepPage);
    };

    /* Does the pointer sit inside something that scrolls vertically itself? */
    var insideOwnScroller = function (node, delta) {
      while (node && node !== document.body && node !== root) {
        if (node.scrollHeight > node.clientHeight) {
          var style = getComputedStyle(node).overflowY;
          if (style === 'auto' || style === 'scroll') {
            if (delta < 0 && node.scrollTop > 0) return true;
            if (delta > 0 && node.scrollTop < node.scrollHeight - node.clientHeight) return true;
          }
        }
        node = node.parentElement;
      }
      return false;
    };

    window.addEventListener('wheel', function (event) {
      if (event.ctrlKey) return;                       /* pinch to zoom */
      if (root.classList.contains('intro-on')) return; /* the intro holds the page */
      if (Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;  /* sideways intent */
      if (insideOwnScroller(event.target, event.deltaY)) return;

      var limit = maxY();
      if (!limit) return;

      event.preventDefault();

      var delta = event.deltaY * (event.deltaMode === 1 ? LINE_HEIGHT : 1);
      wantY = Math.min(limit, Math.max(0, wantY + delta));

      if (scrollFrame === null) {
        atY = window.scrollY || window.pageYOffset;
        root.style.scrollBehavior = 'auto';   /* our easing, not the browser's */
        scrollFrame = requestAnimationFrame(stepPage);
      }
    }, { passive: false });
  }

  /* ---------------------------------------------------------------------
     8. Front page intro
     The page opens on the name alone and holds there, then carries you down
     to the index where About, Portfolio and Contact arrive one after the
     other. Scrolling is held off until they have all landed.

     Skipped entirely for a deep link (index.html#portfolio), under reduced
     motion, and on any page without a hero. The lines are only hidden once
     .intro-on is on <html>, which this adds — so if the script never runs,
     nothing is hidden and nothing is locked.
     --------------------------------------------------------------------- */

  var hero = document.querySelector('.hero');
  var indexSection = document.querySelector('.lines');

  /* The landing now has enough on it to stay put, so the automatic glide to
     the index is off. Set AUTO_INTRO to true to bring it back. */
  var AUTO_INTRO = false;

  /* "See the work" cue glides down to the index */
  var scrollCue = document.querySelector('[data-scroll-cue]');
  if (scrollCue && indexSection) {
    scrollCue.addEventListener('click', function (event) {
      event.preventDefault();
      glideToElement(indexSection, reduceMotion ? 0 : 800);
    });
  }

  if (AUTO_INTRO && hero && indexSection && !reduceMotion && !window.location.hash) {
    var HOLD_MS    = 3200;   /* time on the landing before gliding to the index */
    var GLIDE_MS   = 800;    /* carrying down to the index */
    var STAGGER_MS = 260;    /* between one line and the next */

    var root = document.documentElement;
    var introLines = indexSection.querySelectorAll('.line');
    var introTimers = [];
    var introDone = false;

    root.classList.add('intro-on');
    /* One frame later, so the hidden state is painted before it can animate */
    requestAnimationFrame(function () { root.classList.add('intro-ready'); });

    /* Hold the page still without overflow:hidden, which would also block the
       glide below. Blocking the input events leaves programmatic scrolling free. */
    var swallow = function (event) { event.preventDefault(); };
    var swallowKeys = function (event) {
      var keys = [' ', 'PageDown', 'PageUp', 'ArrowDown', 'ArrowUp', 'Home', 'End'];
      if (keys.indexOf(event.key) !== -1) event.preventDefault();
    };

    var hold = function () {
      window.addEventListener('wheel', swallow, { passive: false });
      window.addEventListener('touchmove', swallow, { passive: false });
      window.addEventListener('keydown', swallowKeys);
    };
    var release = function () {
      window.removeEventListener('wheel', swallow, { passive: false });
      window.removeEventListener('touchmove', swallow, { passive: false });
      window.removeEventListener('keydown', swallowKeys);
    };

    var endIntro = function () {
      if (introDone) return;
      introDone = true;
      for (var i = 0; i < introTimers.length; i++) clearTimeout(introTimers[i]);
      introTimers = [];
      release();
      Array.prototype.forEach.call(introLines, function (line) {
        line.classList.add('is-entered');
      });
      root.classList.remove('intro-on');
      window.removeEventListener('pointerdown', endIntro);
      window.removeEventListener('keydown', endIntro);
    };

    hold();

    /* Anyone who would rather not wait can cut it short */
    window.addEventListener('pointerdown', endIntro);
    window.addEventListener('keydown', endIntro);

    introTimers.push(window.setTimeout(function () {
      glideToElement(indexSection, GLIDE_MS);
    }, HOLD_MS));

    Array.prototype.forEach.call(introLines, function (line, i) {
      introTimers.push(window.setTimeout(function () {
        line.classList.add('is-entered');
      }, HOLD_MS + 260 + i * STAGGER_MS));
    });

    introTimers.push(window.setTimeout(endIntro,
      HOLD_MS + 260 + introLines.length * STAGGER_MS + 500));

    /* Whatever happens, never leave the page held */
    introTimers.push(window.setTimeout(endIntro, 6000));
  }

  /* ---------------------------------------------------------------------
     8b. Hero: cycling word and CNC crosshair
     The tagline's last word steps through data-cycle. The crosshair tracks
     the pointer over the hero and shows its position in millimetres from the
     bottom-left corner (at 96 CSS px per inch), like a CNC position display.
     Both stay still under reduced motion; the crosshair needs a mouse.
     --------------------------------------------------------------------- */

  var cycle = document.querySelector('[data-cycle]');
  if (cycle && !reduceMotion) {
    var words = cycle.getAttribute('data-cycle').split('|');
    var wordIndex = 0;
    window.setInterval(function () {
      cycle.classList.add('is-out');
      window.setTimeout(function () {
        wordIndex = (wordIndex + 1) % words.length;
        cycle.textContent = words[wordIndex];
        cycle.classList.remove('is-out');
      }, 220);
    }, 2200);
  }

  var crosshair = document.querySelector('[data-crosshair]');
  var finePointer = window.matchMedia && window.matchMedia('(pointer: fine)').matches;
  if (crosshair && hero && finePointer && !reduceMotion) {
    var readout = crosshair.querySelector('[data-readout]');
    var PX_TO_MM = 25.4 / 96;
    var pending = null;

    var paint = function () {
      var e = pending; pending = null;
      var box = hero.getBoundingClientRect();
      var x = e.clientX - box.left;
      var y = e.clientY - box.top;
      crosshair.style.setProperty('--x', x + 'px');
      crosshair.style.setProperty('--y', y + 'px');
      if (readout) {
        readout.textContent = 'X ' + (x * PX_TO_MM).toFixed(3) +
          '\u2002Y ' + ((box.height - y) * PX_TO_MM).toFixed(3);
      }
    };

    hero.addEventListener('pointermove', function (e) {
      if (e.pointerType !== 'mouse') return;
      if (!pending) window.requestAnimationFrame(paint);
      pending = e;
      crosshair.classList.add('is-active');
    });
    hero.addEventListener('pointerleave', function () {
      crosshair.classList.remove('is-active');
    });
  }

  /* ---------------------------------------------------------------------
     8c. Inverse-kinematics leg
     A two-link leg hangs from the top ruler. Given a target for the foot,
     the cosine rule gives the knee angle and the hip offset:
       knee  = acos((L1² + L2² − d²) / (2·L1·L2))
       φ     = acos((L1² + d² − L2²) / (2·L1·d))
       hip   = angle to target + φ
     The foot follows the cursor; with no cursor it walks a gait loop (flat
     stance stroke, lifted swing), like Robotic Dog V1. Wide screens only.
     --------------------------------------------------------------------- */

  /* Which interactive piece the landing shows: 'warp' (warping grid),
     'toolpath' (CNC plotter) or 'ik' (inverse-kinematics leg). ?feature=ik in
     the URL overrides it, for comparing. All three are kept in full below. */
  var HERO_FEATURE = 'warp';
  try {
    var featureParam = new URLSearchParams(window.location.search).get('feature');
    if (featureParam === 'ik' || featureParam === 'toolpath' || featureParam === 'warp') HERO_FEATURE = featureParam;
  } catch (e) { /* old browser: keep the default */ }

  var leg = HERO_FEATURE === 'ik' ? document.querySelector('[data-ik-leg]') : null;
  var wideQuery = window.matchMedia ? window.matchMedia('(min-width: 62em)') : null;

  if (leg && hero && wideQuery) {
    var q = function (sel) { return leg.querySelectorAll(sel); };
    var thighEls = q('[data-link="thigh"]');
    var shinEls  = q('[data-link="shin"]');
    var jHip = leg.querySelector('[data-joint="hip"]'),  pHip = leg.querySelector('[data-pin="hip"]');
    var jKnee = leg.querySelector('[data-joint="knee"]'), pKnee = leg.querySelector('[data-pin="knee"]');
    var jFoot = leg.querySelector('[data-joint="foot"]'), pFoot = leg.querySelector('[data-pin="foot"]');
    var arcHip = leg.querySelector('[data-arc="hip"]'), arcKnee = leg.querySelector('[data-arc="knee"]');
    var lblHip = leg.querySelector('[data-label="hip"]'), lblKnee = leg.querySelector('[data-label="knee"]');
    var hint = leg.querySelector('[data-hint]');
    var trail = leg.querySelector('[data-trail]');

    var W = 0, H = 0, hipX = 0, hipY = 0, L1 = 0, L2 = 0;
    var foot = { x: 0, y: 0 }, target = null;   /* target = cursor, or null when idle */
    var running = false, visible = true, startTime = null;

    var setLine = function (els, x1, y1, x2, y2) {
      Array.prototype.forEach.call(els, function (el) {
        el.setAttribute('x1', x1); el.setAttribute('y1', y1);
        el.setAttribute('x2', x2); el.setAttribute('y2', y2);
      });
    };
    var setCircle = function (el, x, y) { el.setAttribute('cx', x); el.setAttribute('cy', y); };
    var deg = function (r) { return r * 180 / Math.PI; };

    /* An arc of radius r round (cx, cy) from angle a0 to a1 (radians, screen axes) */
    var arcPath = function (cx, cy, r, a0, a1) {
      var d = a1 - a0;
      while (d > Math.PI) d -= 2 * Math.PI;
      while (d < -Math.PI) d += 2 * Math.PI;
      var x0 = cx + r * Math.cos(a0), y0 = cy + r * Math.sin(a0);
      var x1 = cx + r * Math.cos(a0 + d), y1 = cy + r * Math.sin(a0 + d);
      return 'M' + x0.toFixed(1) + ' ' + y0.toFixed(1) +
             ' A' + r + ' ' + r + ' 0 0 ' + (d > 0 ? 1 : 0) + ' ' + x1.toFixed(1) + ' ' + y1.toFixed(1);
    };

    /* The idle gait: where the foot should be at phase t (0..1) */
    var groundY, stride, lift;
    var gaitPoint = function (t) {
      if (t < 0.6) {                         /* stance: drag the foot back along the ground */
        var u = t / 0.6;
        return { x: hipX + stride - 2 * stride * u, y: groundY };
      }
      var v = (t - 0.6) / 0.4;               /* swing: lift and bring it forward */
      return { x: hipX - stride * Math.cos(Math.PI * v), y: groundY - lift * Math.sin(Math.PI * v) };
    };

    var measure = function () {
      var box = hero.getBoundingClientRect();
      W = box.width; H = box.height;
      hipX = W * 0.52; hipY = 14;
      L1 = L2 = Math.min(H * 0.27, 250);
      groundY = hipY + 1.5 * L1;
      stride = 0.36 * L1;
      lift = 0.32 * L1;
      if (!foot.x) { foot = gaitPoint(0); }
      /* the dashed gait loop, drawn once per size */
      var pts = [];
      for (var i = 0; i <= 60; i++) { var g = gaitPoint(i / 60); pts.push(g.x.toFixed(1) + ' ' + g.y.toFixed(1)); }
      trail.setAttribute('d', 'M' + pts.join(' L') + ' Z');
      hint.setAttribute('x', hipX + 26); hint.setAttribute('y', hipY + 22);
    };

    var draw = function () {
      var dx = foot.x - hipX, dy = foot.y - hipY;
      var d = Math.sqrt(dx * dx + dy * dy);
      d = Math.max(Math.abs(L1 - L2) + 1, Math.min(L1 + L2 - 0.5, d));   /* stay reachable */
      var toTarget = Math.atan2(dy, dx);
      var phi = Math.acos((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d));
      var knee = Math.acos((L1 * L1 + L2 * L2 - d * d) / (2 * L1 * L2));
      var hipAngle = toTarget + phi;            /* + bends the knee back, away from the drawing */

      var kx = hipX + L1 * Math.cos(hipAngle), ky = hipY + L1 * Math.sin(hipAngle);
      var shinAngle = Math.atan2(foot.y - ky, foot.x - kx);
      var fx = kx + L2 * Math.cos(shinAngle), fy = ky + L2 * Math.sin(shinAngle);

      setLine(thighEls, hipX, hipY, kx, ky);
      setLine(shinEls, kx, ky, fx, fy);
      setCircle(jHip, hipX, hipY); setCircle(pHip, hipX, hipY);
      setCircle(jKnee, kx, ky);    setCircle(pKnee, kx, ky);
      setCircle(jFoot, fx, fy);    setCircle(pFoot, fx, fy);

      /* θ1: hip angle measured from straight down; θ2: the knee's inside angle */
      var down = Math.PI / 2;
      arcHip.setAttribute('d', arcPath(hipX, hipY, 48, down, hipAngle));
      var midH = (down + hipAngle) / 2;
      lblHip.setAttribute('x', (hipX + 70 * Math.cos(midH)).toFixed(1));
      lblHip.setAttribute('y', (hipY + 70 * Math.sin(midH)).toFixed(1));
      lblHip.textContent = 'θ₁ ' + deg(hipAngle - down).toFixed(1) + '°';

      var back = Math.atan2(hipY - ky, hipX - kx);
      arcKnee.setAttribute('d', arcPath(kx, ky, 36, back, shinAngle));
      var span = shinAngle - back;
      while (span > Math.PI) span -= 2 * Math.PI;
      while (span < -Math.PI) span += 2 * Math.PI;
      var midK = back + span / 2;
      lblKnee.setAttribute('x', (kx + 58 * Math.cos(midK)).toFixed(1));
      lblKnee.setAttribute('y', (ky + 58 * Math.sin(midK)).toFixed(1));
      lblKnee.textContent = 'θ₂ ' + deg(knee).toFixed(1) + '°';
    };

    var GAIT_MS = 2600;
    var frame = function (now) {
      if (!running) return;
      if (startTime === null) startTime = now;
      var goal = target || gaitPoint(((now - startTime) % GAIT_MS) / GAIT_MS);
      var ease = target ? 0.16 : 0.35;
      foot.x += (goal.x - foot.x) * ease;
      foot.y += (goal.y - foot.y) * ease;
      trail.style.opacity = target ? 0 : 1;
      draw();
      window.requestAnimationFrame(frame);
    };

    var start = function () {
      if (running || !visible || !wideQuery.matches) return;
      running = true;
      window.requestAnimationFrame(frame);
    };
    var stop = function () { running = false; };

    var setup = function () {
      if (!wideQuery.matches) { stop(); leg.classList.remove('is-ready'); return; }
      measure();
      leg.classList.add('is-ready');
      if (reduceMotion) { foot = gaitPoint(0.3); draw(); return; }   /* one still pose */
      start();
    };

    if (!reduceMotion) {
      hero.addEventListener('pointermove', function (e) {
        if (e.pointerType !== 'mouse') return;
        var box = hero.getBoundingClientRect();
        target = { x: e.clientX - box.left, y: e.clientY - box.top };
      });
      hero.addEventListener('pointerleave', function () { target = null; });

      if ('IntersectionObserver' in window) {
        new IntersectionObserver(function (entries) {
          visible = entries[0].isIntersecting;
          if (visible) start(); else stop();
        }).observe(hero);
      }
    }

    var resizeTimer;
    window.addEventListener('resize', function () {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(setup, 150);
    });
    setup();
  }

  /* ---------------------------------------------------------------------
     8d. CNC toolpath plotter
     The cursor is the tool: it cuts a glowing toolpath that fades over a
     couple of seconds, and the console streams the G-code for each move in
     millimetres from the bottom-left corner. A click plunges (Z move). With
     no cursor, the machine runs its own job: concentric rectangles, like the
     CNC Conversion's final cut. Wide screens only.
     --------------------------------------------------------------------- */

  var tpCanvas = HERO_FEATURE === 'toolpath' ? document.querySelector('[data-toolpath]') : null;
  var tpConsole = document.querySelector('[data-console]');

  if (tpCanvas && tpConsole && hero && wideQuery) {
    var ctx = tpCanvas.getContext('2d');
    var tpLines = tpConsole.querySelector('[data-console-lines]');
    var tpState = tpConsole.querySelector('[data-console-state]');
    var MM = 25.4 / 96;
    var FADE_MS = 2200;
    var cssVar = function (name, fallback) {
      var v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
      return v || fallback;
    };
    var accent = cssVar('--accent', '#14548f');

    var tW = 0, tH = 0, dpr = 1;
    var path = [];          /* {x, y, t} points still visible */
    var plunges = [];       /* {x, y, t} click marks */
    var tool = null;        /* current tool position */
    var cursor = null;      /* cursor position, or null when idle */
    var lastLogged = null, lastLogTime = 0;
    var tpRunning = false, tpVisible = true;
    var jobStart = null;

    var log = function (text, note) {
      var li = document.createElement('li');
      li.textContent = text;
      if (note) li.className = 'is-note';
      tpLines.appendChild(li);
      while (tpLines.children.length > 6) tpLines.removeChild(tpLines.firstChild);
    };
    var fmt = function (p) {
      return 'X' + (p.x * MM).toFixed(3) + ' Y' + ((tH - p.y) * MM).toFixed(3);
    };
    var setState = function (text, run) {
      tpState.textContent = text;
      tpState.classList.toggle('is-run', !!run);
    };

    /* The idle job: three concentric rectangles round a point, traced in turn */
    var jobRects = function () {
      var cx = tW * 0.5, cy = tH * 0.73;   /* the open space above "See the work" */
      var rects = [];
      for (var k = 0; k < 3; k++) {
        var w = 150 - k * 42, h = 96 - k * 28;
        rects.push([[cx - w, cy - h], [cx + w, cy - h], [cx + w, cy + h], [cx - w, cy + h], [cx - w, cy - h]]);
      }
      return rects;
    };
    var JOB_SEG_MS = 520;   /* per straight move */
    var jobPoint = function (elapsed) {
      var rects = jobRects();
      var segs = [];
      rects.forEach(function (r) { for (var i = 0; i < 4; i++) segs.push([r[i], r[i + 1]]); });
      var total = segs.length * JOB_SEG_MS + 900;           /* pause before repeating */
      var t = elapsed % total;
      var idx = Math.min(segs.length - 1, Math.floor(t / JOB_SEG_MS));
      var u = Math.min(1, (t - idx * JOB_SEG_MS) / JOB_SEG_MS);
      var a = segs[idx][0], b = segs[idx][1];
      return { x: a[0] + (b[0] - a[0]) * u, y: a[1] + (b[1] - a[1]) * u,
               end: { x: b[0], y: b[1] }, corner: idx, done: t >= segs.length * JOB_SEG_MS };
    };
    var lastCorner = -1;

    var resize = function () {
      var box = hero.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      tW = box.width; tH = box.height;
      tpCanvas.width = Math.round(tW * dpr);
      tpCanvas.height = Math.round(tH * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    var render = function (now) {
      ctx.clearRect(0, 0, tW, tH);
      while (path.length && now - path[0].t > FADE_MS) path.shift();
      while (plunges.length && now - plunges[0].t > FADE_MS * 1.5) plunges.shift();

      /* the cut: a wide soft groove under a crisp centre line */
      for (var pass = 0; pass < 2; pass++) {
        for (var i = 1; i < path.length; i++) {
          var a = path[i - 1], b = path[i];
          if (b.gap) continue;
          var life = 1 - (now - b.t) / FADE_MS;
          ctx.globalAlpha = Math.max(0, life) * (pass === 0 ? 0.12 : 0.85);
          ctx.strokeStyle = accent;
          ctx.lineWidth = pass === 0 ? 9 : 1.4;
          ctx.lineCap = 'round';
          ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
        }
      }
      /* plunge marks: a circle with a cross */
      plunges.forEach(function (p) {
        var life = 1 - (now - p.t) / (FADE_MS * 1.5);
        ctx.globalAlpha = Math.max(0, life);
        ctx.strokeStyle = accent; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.arc(p.x, p.y, 9, 0, Math.PI * 2); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(p.x - 13, p.y); ctx.lineTo(p.x + 13, p.y);
        ctx.moveTo(p.x, p.y - 13); ctx.lineTo(p.x, p.y + 13); ctx.stroke();
      });
      /* the tool: a ring with a dot, only drawn while the machine runs itself
         (with a cursor, the crosshair is the tool) */
      if (tool && !cursor) {
        ctx.globalAlpha = 1;
        ctx.strokeStyle = accent; ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.arc(tool.x, tool.y, 7, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = accent;
        ctx.beginPath(); ctx.arc(tool.x, tool.y, 2, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1;
    };

    var tick = function (now) {
      if (!tpRunning) return;
      if (cursor) {
        tool = cursor;
        if (!lastLogged || Math.hypot(cursor.x - lastLogged.x, cursor.y - lastLogged.y) > 24 || now - lastLogTime > 600) {
          if (!lastLogged || cursor.x !== lastLogged.x || cursor.y !== lastLogged.y) {
            log('G1 ' + fmt(cursor) + ' F300');
            lastLogged = { x: cursor.x, y: cursor.y }; lastLogTime = now;
          }
        }
      } else {
        if (jobStart === null) { jobStart = now; lastCorner = -1; log('; job: RectanglesV2.nc', true); setState('RUN', true); }
        var jp = jobPoint(now - jobStart);
        if (jp.done) { tool = null; setState('IDLE'); }
        else {
          if (jp.corner !== lastCorner) {
            if (jp.corner % 4 === 0) { path.push({ x: jp.x, y: jp.y, t: now, gap: true }); log('G0 ' + fmt(jp) + ' ; rapid'); }
            lastCorner = jp.corner;
            log('G1 ' + fmt(jp.end) + ' F300');
            setState('RUN', true);
          }
          tool = { x: jp.x, y: jp.y };
          path.push({ x: jp.x, y: jp.y, t: now });
        }
        if (jp.done && lastCorner !== -2) { lastCorner = -2; log('M5 ; spindle off', true); }
        if (!jp.done && lastCorner === -2) { lastCorner = -1; }
      }
      render(now);
      window.requestAnimationFrame(tick);
    };

    var tpStart = function () {
      if (tpRunning || !tpVisible || !wideQuery.matches) return;
      tpRunning = true;
      window.requestAnimationFrame(tick);
    };

    var tpSetup = function () {
      if (!wideQuery.matches) {
        tpRunning = false;
        tpCanvas.classList.remove('is-ready'); tpConsole.classList.remove('is-ready');
        return;
      }
      resize();
      tpCanvas.classList.add('is-ready'); tpConsole.classList.add('is-ready');
      if (reduceMotion) {
        log('; move the mouse to jog', true);
        return;
      }
      tpStart();
    };

    if (!reduceMotion) {
      hero.addEventListener('pointermove', function (e) {
        if (e.pointerType !== 'mouse') return;
        var box = hero.getBoundingClientRect();
        var p = { x: e.clientX - box.left, y: e.clientY - box.top, t: performance.now() };
        if (!cursor) {
          path.push({ x: p.x, y: p.y, t: p.t, gap: true });    /* lift between jobs */
          jobStart = null; setState('JOG', true);
          log('M3 S12000 ; spindle on', true);
        }
        cursor = p;
        path.push(p);
      });
      hero.addEventListener('pointerleave', function () {
        cursor = null; tool = null; jobStart = null;
        setState('IDLE');
      });
      hero.addEventListener('pointerdown', function (e) {
        if (e.pointerType !== 'mouse' || e.target.closest('a, button')) return;
        var box = hero.getBoundingClientRect();
        var p = { x: e.clientX - box.left, y: e.clientY - box.top, t: performance.now() };
        plunges.push(p);
        log('G1 Z-1.000 F100 ; plunge');
      });
      if ('IntersectionObserver' in window) {
        new IntersectionObserver(function (entries) {
          tpVisible = entries[0].isIntersecting;
          if (tpVisible) tpStart(); else tpRunning = false;
        }).observe(hero);
      }
    }

    var tpResizeTimer;
    window.addEventListener('resize', function () {
      clearTimeout(tpResizeTimer);
      tpResizeTimer = setTimeout(tpSetup, 150);
    });
    tpSetup();
  }

  /* ---------------------------------------------------------------------
     8e. Warping grid
     The blueprint grid redrawn on a canvas as lines sampled every few pixels.
     Each sample is pulled towards the cursor by a Gaussian well, and pushed
     outwards by any ripple passing through it (a click sends one). Lines near
     the cursor are tinted with the accent. With no cursor, a slow wandering
     point keeps it moving. Works with touch too; static under reduced motion.
     --------------------------------------------------------------------- */

  var warp = HERO_FEATURE === 'warp' ? document.querySelector('[data-warp-grid]') : null;

  if (warp && hero) {
    var wctx = warp.getContext('2d');
    var rootStyle = getComputedStyle(document.documentElement);
    var inkRGB = (rootStyle.getPropertyValue('--c-ink-rgb') || '16, 24, 35').trim();
    var ruleColour = rootStyle.getPropertyValue('--c-rule').trim() || '#c2d3e6';
    var accentColour = rootStyle.getPropertyValue('--accent').trim() || '#14548f';

    var GAP = 20, MAJOR = 5, STEP = 10;     /* line spacing, heavy-line interval, sample step */
    var WELL = 0.42, SIGMA = 160;           /* pull strength and radius of the cursor well */
    var RIPPLE_SPEED = 0.75, RIPPLE_W = 34, RIPPLE_AMP = 22, RIPPLE_LIFE = 1700;

    var gw = 0, gh = 0, gdpr = 1;
    var pointer = null;                     /* real cursor/touch position */
    var focus = { x: 0, y: 0 };             /* smoothed focus the well sits on */
    var strength = 0;                       /* eases in and out with the cursor */
    var ripples = [];
    var warpRunning = false, warpVisible = true, t0 = null;

    var sizeWarp = function () {
      var box = hero.getBoundingClientRect();
      gdpr = Math.min(window.devicePixelRatio || 1, 2);
      gw = box.width; gh = box.height;
      warp.width = Math.round(gw * gdpr);
      warp.height = Math.round(gh * gdpr);
      wctx.setTransform(gdpr, 0, 0, gdpr, 0, 0);
      if (!focus.x) { focus.x = gw / 2; focus.y = gh / 2; }
    };

    /* Displaced position of a grid point */
    var displace = function (x, y, now, out) {
      var dx = x - focus.x, dy = y - focus.y;
      var r2 = dx * dx + dy * dy;
      var pull = WELL * strength * Math.exp(-r2 / (2 * SIGMA * SIGMA));
      var ox = -dx * pull, oy = -dy * pull;
      for (var i = 0; i < ripples.length; i++) {
        var rp = ripples[i];
        var age = now - rp.t;
        var rx = x - rp.x, ry = y - rp.y;
        var r = Math.sqrt(rx * rx + ry * ry) || 1;
        var front = age * RIPPLE_SPEED;
        var band = Math.exp(-((r - front) * (r - front)) / (2 * RIPPLE_W * RIPPLE_W));
        var amp = RIPPLE_AMP * band * (1 - age / RIPPLE_LIFE);
        ox += rx / r * amp; oy += ry / r * amp;
      }
      out.x = x + ox; out.y = y + oy;
    };

    var tmp = { x: 0, y: 0 };
    var strokeGrid = function (now, colourFor) {
      var cols = Math.ceil(gw / GAP), rows = Math.ceil(gh / GAP);
      var offX = (gw % GAP) / 2, offY = (gh % GAP) / 2;     /* centre the grid */
      for (var pass = 0; pass < 2; pass++) {                /* minor lines, then major */
        wctx.beginPath();
        for (var c = 0; c <= cols; c++) {
          if ((c % MAJOR === 0) !== (pass === 1)) continue;
          var x = offX + c * GAP;
          for (var y = -GAP; y <= gh + GAP; y += STEP) {
            displace(x, y, now, tmp);
            if (y === -GAP) wctx.moveTo(tmp.x, tmp.y); else wctx.lineTo(tmp.x, tmp.y);
          }
        }
        for (var rI = 0; rI <= rows; rI++) {
          if ((rI % MAJOR === 0) !== (pass === 1)) continue;
          var yy = offY + rI * GAP;
          for (var xx = -GAP; xx <= gw + GAP; xx += STEP) {
            displace(xx, yy, now, tmp);
            if (xx === -GAP) wctx.moveTo(tmp.x, tmp.y); else wctx.lineTo(tmp.x, tmp.y);
          }
        }
        wctx.strokeStyle = colourFor(pass === 1);
        wctx.lineWidth = 1;
        wctx.stroke();
      }
    };

    var drawWarp = function (now) {
      wctx.clearRect(0, 0, gw, gh);
      strokeGrid(now, function (major) { return major ? ruleColour : 'rgba(' + inkRGB + ', 0.06)'; });
      /* tint pass: the same lines again, coloured by a glow round the focus */
      var glow = strength + (ripples.length ? 0.6 : 0);
      if (glow > 0.02) {
        var g = wctx.createRadialGradient(focus.x, focus.y, 0, focus.x, focus.y, SIGMA * 1.6);
        g.addColorStop(0, accentColour);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        wctx.globalAlpha = Math.min(1, glow) * 0.8;
        strokeGrid(now, function () { return g; });
        wctx.globalAlpha = 1;
      }
    };

    var warpFrame = function (now) {
      if (!warpRunning) return;
      if (t0 === null) t0 = now;
      var goal;
      if (pointer) {
        goal = pointer;
        strength += (1 - strength) * 0.08;
      } else {
        var s = (now - t0) / 1000;           /* idle: a slow Lissajous drift */
        goal = { x: gw * (0.5 + 0.32 * Math.sin(s * 0.31)), y: gh * (0.5 + 0.28 * Math.sin(s * 0.47 + 1)) };
        strength += (0.45 - strength) * 0.02;
      }
      focus.x += (goal.x - focus.x) * 0.14;
      focus.y += (goal.y - focus.y) * 0.14;
      ripples = ripples.filter(function (rp) { return now - rp.t < RIPPLE_LIFE; });
      drawWarp(now);
      window.requestAnimationFrame(warpFrame);
    };

    var warpStart = function () {
      if (warpRunning || !warpVisible) return;
      warpRunning = true;
      window.requestAnimationFrame(warpFrame);
    };

    var warpSetup = function () {
      sizeWarp();
      hero.classList.add('has-warp');
      if (reduceMotion) { strength = 0; drawWarp(0); return; }   /* a still, flat grid */
      warpStart();
    };

    if (!reduceMotion) {
      var toLocal = function (e) {
        var box = hero.getBoundingClientRect();
        return { x: e.clientX - box.left, y: e.clientY - box.top };
      };
      hero.addEventListener('pointermove', function (e) { pointer = toLocal(e); });
      hero.addEventListener('pointerleave', function () { pointer = null; });
      hero.addEventListener('pointerdown', function (e) {
        if (e.target.closest('a, button')) return;
        var p = toLocal(e);
        ripples.push({ x: p.x, y: p.y, t: performance.now() });
        if (ripples.length > 6) ripples.shift();
        if (e.pointerType !== 'mouse') pointer = null;   /* a tap ripples, then lets go */
      });
      if ('IntersectionObserver' in window) {
        new IntersectionObserver(function (entries) {
          warpVisible = entries[0].isIntersecting;
          if (warpVisible) warpStart(); else warpRunning = false;
        }).observe(hero);
      }
    }

    var warpResizeTimer;
    window.addEventListener('resize', function () {
      clearTimeout(warpResizeTimer);
      warpResizeTimer = setTimeout(sizeWarp, 150);
    });
    warpSetup();
  }

  /* ---------------------------------------------------------------------
     8f. CNC plotter — the drawings on the right, in turn
     A virtual CNC traces each drawing in js/plot-drawings.js from its
     toolpaths: rapid (G0) to the start of each path, cut (G1) along it, with
     the console streaming G-code and a progress percentage. When a job ends,
     the real image fades in over the traced lines, its callouts appear, and
     the title block shows its subject and sheet number. After a pause the
     next drawing is plotted. Each visit starts one drawing further on.
     "Run again" replays the current one. Skipped under reduced motion (the
     first drawing just shows) and when the toolpath sample is the landing
     feature, since that uses the console.
     --------------------------------------------------------------------- */

  var plotInk = document.querySelector('[data-plot-ink]');
  var plotTool = document.querySelector('[data-plot-tool]');
  var plotImg = plotInk ? plotInk.parentNode.querySelector('img') : null;
  var DRAWINGS = window.PLOT_DRAWINGS || [];

  var plotWillRun = !!(plotInk && plotTool && plotImg && hero && DRAWINGS.length &&
      HERO_FEATURE !== 'toolpath' && !reduceMotion);
  /* The image starts hidden (.plot-pending in the HTML) so it never flashes
     before the plot; if the plot is not going to run, show it straight away. */
  if (hero && !plotWillRun) hero.classList.remove('plot-pending');

  if (plotWillRun) {
    var inkCtx = plotInk.getContext('2d'), toolCtx = plotTool.getContext('2d');
    var con = document.querySelector('[data-console]');
    var conLines = con && con.querySelector('[data-console-lines]');
    var conState = con && con.querySelector('[data-console-state]');
    var rerun = con && con.querySelector('[data-plot-rerun]');
    var calloutBox = plotInk.parentNode.querySelector('.callouts');
    var tbSubject = document.querySelector('[data-tb-subject]');
    var tbSheet = document.querySelector('[data-tb-sheet]');
    var plotAccent = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#14548f';
    var SVG_NS = 'http://www.w3.org/2000/svg';
    var CUT_SECONDS = 9;          /* how long each drawing takes */
    var RAPID_FACTOR = 7;         /* rapids move this many times faster than cuts */
    var HOLD_MS = 7000;           /* time a finished drawing stays up before the next */

    var current = 0, D = null, moves = [], TOTAL = 0;
    var scale = 1, pw = 0, ph = 0, pdpr = 1;
    var drawnUpTo = 0, plotStart = null, plotting = false, nextTimer = null;

    /* Start each visit one drawing further on */
    try {
      current = (parseInt(localStorage.getItem('plotIndex'), 10) || 0) % DRAWINGS.length;
      localStorage.setItem('plotIndex', String((current + 1) % DRAWINGS.length));
    } catch (e) { current = 0; }

    /* Timeline of alternating rapid and cut moves for one drawing */
    var buildMoves = function (d) {
      var list = [], clock = 0, length = 0, here = [0, 0];
      d.paths.forEach(function (p) {
        for (var i = 1; i < p.length; i++) length += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]);
      });
      var feed = length / CUT_SECONDS;
      d.paths.forEach(function (p) {
        var rapid = Math.hypot(p[0][0] - here[0], p[0][1] - here[1]) / (feed * RAPID_FACTOR);
        list.push({ kind: 'rapid', from: here, to: p[0], t: clock, dur: rapid });
        clock += rapid;
        for (var i = 1; i < p.length; i++) {
          var dur = Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]) / feed;
          list.push({ kind: 'cut', from: p[i - 1], to: p[i], t: clock, dur: dur, last: i === p.length - 1 });
          clock += dur;
        }
        here = p[p.length - 1];
      });
      moves = list; TOTAL = clock;
    };

    /* Rebuild the callouts for a drawing (same markup as the static ones) */
    var renderCallouts = function (d) {
      if (!calloutBox) return;
      calloutBox.innerHTML = '';
      var svg = document.createElementNS(SVG_NS, 'svg');
      svg.setAttribute('class', 'callouts__lines');
      svg.setAttribute('viewBox', '0 0 100 100');
      svg.setAttribute('preserveAspectRatio', 'none');
      calloutBox.appendChild(svg);
      d.callouts.forEach(function (c, i) {
        var line = document.createElementNS(SVG_NS, 'line');
        line.setAttribute('x1', c[0]); line.setAttribute('y1', c[1]);
        line.setAttribute('x2', c[2]); line.setAttribute('y2', c[3]);
        line.style.setProperty('--i', i);
        svg.appendChild(line);
        var dot = document.createElement('span');
        dot.className = 'callout__dot';
        dot.style.cssText = '--i:' + i + '; left:' + c[0] + '%; top:' + c[1] + '%';
        calloutBox.appendChild(dot);
        var label = document.createElement('span');
        label.className = 'callout__label callout__label--' + c[4];
        label.style.cssText = '--i:' + i + '; left:' + c[2] + '%; top:' + c[3] + '%';
        label.textContent = c[5];
        calloutBox.appendChild(label);
      });
    };

    var conLog = function (text, note) {
      if (!conLines) return;
      var li = document.createElement('li');
      li.textContent = text;
      if (note) li.className = 'is-note';
      conLines.appendChild(li);
      while (conLines.children.length > 6) conLines.removeChild(conLines.firstChild);
    };
    var mm = function (pt) {     /* drawing px -> mm from the drawing's bottom-left */
      return 'X' + (pt[0] * scale * 25.4 / 96).toFixed(3) + ' Y' + ((D.h - pt[1]) * scale * 25.4 / 96).toFixed(3);
    };
    var setConState = function (text, run) {
      if (!conState) return;
      conState.textContent = text;
      conState.classList.toggle('is-run', !!run);
    };

    var inkStyle = function () {
      inkCtx.strokeStyle = plotAccent;
      inkCtx.lineWidth = 1.5 / scale;
      inkCtx.lineCap = 'round';
      inkCtx.lineJoin = 'round';
    };

    /* Put down the ink for moves [drawnUpTo, upTo), logging G-code if asked */
    var inkTo = function (upTo, logIt) {
      inkStyle();
      inkCtx.beginPath();
      for (var i = drawnUpTo; i < upTo; i++) {
        var m = moves[i];
        if (m.kind === 'cut') { inkCtx.moveTo(m.from[0], m.from[1]); inkCtx.lineTo(m.to[0], m.to[1]); }
        if (logIt) {
          if (m.kind === 'rapid') conLog('G0 ' + mm(m.to));
          else if (m.last) conLog('G1 ' + mm(m.to) + ' F1200');
        }
      }
      inkCtx.stroke();
      drawnUpTo = Math.max(drawnUpTo, upTo);
    };

    var clearInk = function () {
      inkCtx.save(); inkCtx.setTransform(1, 0, 0, 1, 0, 0);
      inkCtx.clearRect(0, 0, plotInk.width, plotInk.height); inkCtx.restore();
    };

    var sizePlot = function () {
      if (!D) return;
      var box = plotImg.getBoundingClientRect();
      pdpr = Math.min(window.devicePixelRatio || 1, 2);
      pw = box.width; ph = box.height;
      scale = pw / D.w;
      [plotInk, plotTool].forEach(function (cv) {
        cv.width = Math.round(pw * pdpr); cv.height = Math.round(ph * pdpr);
      });
      inkCtx.setTransform(pdpr * scale, 0, 0, pdpr * scale, 0, 0);
      toolCtx.setTransform(pdpr, 0, 0, pdpr, 0, 0);
      var upTo = drawnUpTo; drawnUpTo = 0; inkTo(upTo, false);   /* re-ink at the new size */
    };

    var drawTool = function (pos, lifted) {
      toolCtx.clearRect(0, 0, pw, ph);
      if (!pos) return;
      var x = pos[0] * scale, y = pos[1] * scale;
      toolCtx.strokeStyle = plotAccent;
      toolCtx.lineWidth = 1.3;
      toolCtx.setLineDash(lifted ? [3, 3] : []);
      toolCtx.beginPath(); toolCtx.arc(x, y, lifted ? 9 : 6, 0, Math.PI * 2); toolCtx.stroke();
      toolCtx.setLineDash([]);
      toolCtx.beginPath();
      toolCtx.moveTo(x - 14, y); toolCtx.lineTo(x - 8, y); toolCtx.moveTo(x + 8, y); toolCtx.lineTo(x + 14, y);
      toolCtx.moveTo(x, y - 14); toolCtx.lineTo(x, y - 8); toolCtx.moveTo(x, y + 8); toolCtx.lineTo(x, y + 14);
      toolCtx.stroke();
      if (!lifted) {
        toolCtx.fillStyle = plotAccent;
        toolCtx.beginPath(); toolCtx.arc(x, y, 1.8, 0, Math.PI * 2); toolCtx.fill();
      }
    };

    var moveAt = function (t) {             /* binary search for the move running at t */
      var lo = 0, hi = moves.length - 1;
      while (lo < hi) {
        var mid = (lo + hi + 1) >> 1;
        if (moves[mid].t <= t) lo = mid; else hi = mid - 1;
      }
      return lo;
    };

    var finish = function () {
      plotting = false;
      inkTo(moves.length, false);
      drawTool(null);
      hero.classList.remove('is-plotting');
      hero.classList.add('plot-done');
      conLog('M5 ; spindle off', true);
      conLog('; job complete: ' + D.job, true);
      setConState('DONE');
      if (rerun) rerun.hidden = false;
      if (DRAWINGS.length > 1) {
        var next = (current + 1) % DRAWINGS.length;
        ensurePaths(DRAWINGS[next], function () {});   /* fetch it while this one is on show */
        nextTimer = window.setTimeout(function () { loadDrawing(next); }, HOLD_MS);
      }
    };

    var plotFrame = function (now) {
      if (!plotting) return;
      if (plotStart === null) plotStart = now;
      var t = (now - plotStart) / 1000;
      if (t >= TOTAL) { finish(); return; }
      var i = moveAt(t);
      inkTo(i, true);                      /* everything before the current move */
      var m = moves[i];
      var u = m.dur ? Math.min(1, (t - m.t) / m.dur) : 1;
      var pos = [m.from[0] + (m.to[0] - m.from[0]) * u, m.from[1] + (m.to[1] - m.from[1]) * u];
      if (m.kind === 'cut') {              /* the part of the current cut done so far */
        inkStyle();
        inkCtx.beginPath(); inkCtx.moveTo(m.from[0], m.from[1]); inkCtx.lineTo(pos[0], pos[1]); inkCtx.stroke();
      }
      drawTool(pos, m.kind === 'rapid');
      setConState('RUN ' + Math.floor(t / TOTAL * 100) + '%', true);
      window.requestAnimationFrame(plotFrame);
    };

    var runJob = function () {
      window.clearTimeout(nextTimer);
      clearInk(); drawnUpTo = 0; plotStart = null;
      hero.classList.remove('plot-done');
      hero.classList.add('is-plotting');
      hero.classList.remove('plot-pending');
      if (rerun) rerun.hidden = true;
      if (conLines) conLines.innerHTML = '';
      conLog('; job: ' + D.job + ' (' + D.paths.length + ' paths)', true);
      conLog('G21 G90 ; mm, absolute', true);
      conLog('M3 S12000 ; spindle on', true);
      plotting = true;
      window.requestAnimationFrame(plotFrame);
    };

    /* Toolpaths live in one file per drawing (paths_src) and load on demand */
    var ensurePaths = function (d, done) {
      if (d.paths) { done(true); return; }
      var cached = window.PLOT_PATHS && window.PLOT_PATHS[d.id];
      if (cached) { d.paths = cached; done(true); return; }
      if (!d.paths_src) { done(false); return; }
      var s = document.createElement('script');
      s.src = d.paths_src;
      s.onload = function () {
        d.paths = window.PLOT_PATHS && window.PLOT_PATHS[d.id];
        done(!!d.paths);
      };
      s.onerror = function () { done(false); };
      document.head.appendChild(s);
    };

    /* Swap the image, callouts and title block to drawing n, then plot it */
    var loadDrawing = function (n) {
      window.clearTimeout(nextTimer);
      plotting = false;
      ensurePaths(DRAWINGS[n], function (ok) {
        if (!ok) {                                   /* couldn't load: show the image, move on */
          hero.classList.remove('plot-pending', 'is-plotting');
          return;
        }
        showDrawing(n);
      });
    };

    var showDrawing = function (n) {
      current = n; D = DRAWINGS[n];
      buildMoves(D);
      hero.classList.remove('plot-done');
      hero.classList.add('is-plotting');           /* hides the old image and callouts */
      window.setTimeout(function () {              /* let the old image fade first */
        clearInk(); drawnUpTo = 0;
        var go = function () {
          plotImg.removeEventListener('load', go);
          sizePlot(); renderCallouts(D); runJob();
        };
        if (plotImg.getAttribute('src') === D.img && plotImg.complete) { go(); return; }
        plotImg.addEventListener('load', go);
        plotImg.alt = D.alt;
        plotImg.setAttribute('width', D.w); plotImg.setAttribute('height', D.h);
        plotImg.src = D.img;
      }, hero.classList.contains('plot-pending') ? 0 : 900);
      if (tbSubject) tbSubject.textContent = D.title;
      if (tbSheet) tbSheet.textContent = D.sheet + ' of 9';
    };

    if (con && wideQuery && HERO_FEATURE !== 'toolpath') {
      var showConsole = function () { con.classList.toggle('is-ready', wideQuery.matches); };
      showConsole();
      if (wideQuery.addEventListener) wideQuery.addEventListener('change', showConsole);
    }
    if (rerun) rerun.addEventListener('click', runJob);

    var plotResize;
    window.addEventListener('resize', function () {
      clearTimeout(plotResize);
      plotResize = setTimeout(sizePlot, 150);
    });

    window.setTimeout(function () { loadDrawing(current); }, 350);
  }

  /* ---------------------------------------------------------------------
     9. Footer year (saves editing every page each January)
     --------------------------------------------------------------------- */

  var year = document.querySelector('[data-year]');
  if (year) year.textContent = new Date().getFullYear();

  /* ---------------------------------------------------------------------
     Project videos: they are marked data-autoplay with preload="none", so
     nothing downloads when the page opens. Each one starts loading and
     playing when it scrolls near the screen, and pauses when it leaves.
     --------------------------------------------------------------------- */
  var autoVideos = document.querySelectorAll('video[data-autoplay]');
  var playVid = function (v) {
    if (v.preload !== 'auto') v.preload = 'auto';
    var p = v.play();
    if (p && p.catch) p.catch(function () { /* blocked (e.g. low-power mode): poster stays */ });
  };
  if (autoVideos.length) {
    if ('IntersectionObserver' in window) {
      var vidObserver = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          if (e.isIntersecting) playVid(e.target);
          else if (!e.target.paused) e.target.pause();
        });
      }, { rootMargin: '200px 0px' });
      Array.prototype.forEach.call(autoVideos, function (v) { vidObserver.observe(v); });
    } else {
      Array.prototype.forEach.call(autoVideos, playVid);
    }
  }
}());
