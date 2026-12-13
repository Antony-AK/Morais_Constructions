
import { useLayoutEffect, useRef } from 'react';
import { gsap } from '../lib/gsap';
import { gridImages } from '../data/media';

const copy = [
  {
    kicker: 'The living space',
    title: 'Everything within reach.',
    tags: 'Open plan · Oak joinery · Deep windows',
    text: 'Rooms are arranged so daily life stays close: kitchen, table and garden in one easy sweep of light.',
  },
  {
    kicker: 'The dining room',
    title: 'Evenings that linger.',
    tags: 'Warm materials · Layered light · Stone',
    text: 'Warm light and honest materials let the day end slowly, with the table at the centre of the home.',
  },
  {
    kicker: 'The exterior',
    title: 'A house that glows.',
    tags: 'Glass pavilion · Floating roof · Landscape',
    text: 'At dusk the glazed pavilion becomes a lantern, softly lit from within and quiet from the street.',
  },
];

// Use the first 3 imported project images.
// Each slide gets the next image as its thumbnail.
const galleryImages = gridImages.slice(5, 8).map((image, index) => ({
  ...image,
  thumb: gridImages[(index + 1) % gridImages.length]?.src ?? image.src,
}));

// Real box geometry
const cardPose = (stage) => {
  const W = stage.clientWidth;
  const H = stage.clientHeight;
  const mobile = W < 800;

  return mobile
    ? {
        left: W * 0.05,
        top: H * 0.1,
        width: W * 0.9,
        height: H * 0.42,
        borderRadius: 28,
      }
    : {
        left: W * 0.08,
        top: H * 0.08,
        width: W * 0.4,
        height: H * 0.84,
        borderRadius: 28,
      };
};

const toCard = (stage) => ({
  left: () => cardPose(stage()).left,
  top: () => cardPose(stage()).top,
  width: () => cardPose(stage()).width,
  height: () => cardPose(stage()).height,
  borderRadius: 28,
});

const FULL = {
  left: 0,
  top: 0,
  width: '100%',
  height: '100%',
  borderRadius: 0,
};

export default function InsideGallery() {
  const root = useRef(null);
  const stageRef = useRef(null);

  useLayoutEffect(() => {
    const el = root.current;
    const stage = () => stageRef.current;

    if (!el || !stage()) return;

    const mm = gsap.matchMedia();

    const ctx = gsap.context(() => {
      mm.add(
        {
          desktop: '(min-width: 800px)',
          mobile: '(max-width: 799px)',
          reduce: '(prefers-reduced-motion: reduce)',
        },
        (c) => {
          const { reduce } = c.conditions;

          const layers = gsap.utils.toArray('.ig-layer');
          const texts = gsap.utils.toArray('.ig-text');
          const thumbs = gsap.utils.toArray('.ig-thumb');
          const nums = gsap.utils.toArray('.ig-count span');

          const bgs = ['#FBFAF7', '#EFE8D9', '#FBFAF7'];

          if (reduce) {
            layers.forEach((layer, i) => {
              gsap.set(layer, {
                ...cardPose(stage()),
                display: i ? 'none' : 'block',
              });
            });

            gsap.set(texts, {
              autoAlpha: (i) => (i ? 0 : 1),
            });

            gsap.set(thumbs, {
              autoAlpha: (i) => (i ? 0 : 1),
            });

            return;
          }

          gsap.set(layers, {
            ...FULL,
            yPercent: (i) => (i === 0 ? 0 : 100),
          });

          gsap.set(texts, { autoAlpha: 0 });
          gsap.set(thumbs, { autoAlpha: 0 });
          gsap.set(nums, { autoAlpha: 0 });
          gsap.set(nums[0], { autoAlpha: 1 });

          gsap.set(stage(), {
            backgroundColor: bgs[0],
          });

          const tl = gsap.timeline({
            defaults: { ease: 'none' },
            scrollTrigger: {
              trigger: el,
              start: 'top top',
              end: '+=520%',
              pin: true,
              scrub: 0.8,
              invalidateOnRefresh: true,
              anticipatePin: 1,
            },
          });

          const showText = (i, at) => {
            tl.fromTo(
              texts[i],
              { autoAlpha: 0, y: 40 },
              {
                autoAlpha: 1,
                y: 0,
                duration: 0.8,
                ease: 'power2.out',
              },
              at
            );

            tl.fromTo(
              thumbs[i],
              { autoAlpha: 0, y: 30, scale: 0.9 },
              {
                autoAlpha: 1,
                y: 0,
                scale: 1,
                duration: 0.8,
                ease: 'power2.out',
              },
              at === '>-0.7' ? '<0.15' : at
            );
          };

          // Initial slide
          tl.to({}, { duration: 0.5 });

          tl.to(layers[0], {
            ...toCard(stage),
            duration: 1.6,
            ease: 'power2.inOut',
          });

          showText(0, '>-0.7');

          tl.to({}, { duration: 1 });

          // Remaining slides
          for (let i = 1; i < layers.length; i += 1) {
            tl.to(
              [texts[i - 1], thumbs[i - 1]],
              {
                autoAlpha: 0,
                y: -30,
                duration: 0.6,
                ease: 'power2.in',
              }
            )
              .to(
                layers[i],
                {
                  yPercent: 0,
                  duration: 1.4,
                  ease: 'power3.inOut',
                },
                '>'
              )
              .to(
                stage(),
                {
                  backgroundColor: bgs[i],
                  duration: 1.4,
                },
                '<'
              )
              .to(
                nums[i - 1],
                {
                  autoAlpha: 0,
                  duration: 0.3,
                },
                '<'
              )
              .to(
                nums[i],
                {
                  autoAlpha: 1,
                  duration: 0.3,
                },
                '<0.8'
              )
              .to(
                layers[i],
                {
                  ...toCard(stage),
                  duration: 1.6,
                  ease: 'power2.inOut',
                },
                '>0.3'
              );

            showText(i, '>-0.7');

            tl.to({}, { duration: 1 });
          }

          return () => tl.scrollTrigger?.kill();
        }
      );
    }, el);

    return () => {
      mm.revert();
      ctx.revert();
    };
  }, []);

  return (
    <section
      ref={root}
      className="ig"
      data-nav="dark"
      aria-label="Inside the project"
    >
      <div ref={stageRef} className="ig-stage">

        {/* Main gallery images from gridImages */}
        {galleryImages.map((image, i) => (
          <div
            key={image.src}
            className="ig-layer"
            style={{ zIndex: i + 1 }}
          >
            <img
              src={image.src}
              alt={image.alt}
              width="2000"
              height="1300"
              loading={i === 0 ? 'eager' : 'lazy'}
              decoding="async"
            />
          </div>
        ))}

        {/* Slide content */}
        {copy.map((item) => (
          <div
            key={item.title}
            className="ig-text"
            style={{ zIndex: 10 }}
          >
            <p className="eyebrow">{item.kicker}</p>

            <h2 className="h-sm ig-h">
              {item.title}
            </h2>

            <p className="small">
              {item.text}
            </p>

            <p className="eyebrow ig-tags">
              {item.tags}
            </p>
          </div>
        ))}

        {/* Thumbnail images from gridImages */}
        {galleryImages.map((image, i) => (
          <img
            key={`thumb-${i}`}
            className="ig-thumb"
            src={image.thumb}
            alt=""
            width="240"
            height="320"
            loading="lazy"
            decoding="async"
          />
        ))}

        {/* Slide counter */}
        <div className="ig-count eyebrow">
          <em>Inside the project</em>

          <div className="nums">
            {copy.map((_, i) => (
              <span key={i}>
                {String(i + 1).padStart(2, '0')} /{' '}
                {String(copy.length).padStart(2, '0')}
              </span>
            ))}
          </div>
        </div>

      </div>
    </section>
  );
}
