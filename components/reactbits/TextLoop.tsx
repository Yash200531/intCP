import styles from './TextLoop.module.css';

/**
 * TextLoop - own-code tape X inspired by the React Bits tape
 * preset: two crossing bands with one phrase travelling in
 * opposite directions, filling their container corner to corner.
 * Decorative and
 * aria-hidden (the page already says it in words); pure CSS, so
 * no JS measurement, drag handling, or animation library needed.
 */

export default function TextLoop({
  text = "Let's Talk",
  separator = '✦',
}: {
  text?: string;
  separator?: string;
}) {
  const unit = `${text.toUpperCase()} ${separator} `;
  // Enough repeats that one half always covers a wide viewport on
  // its own (seamless -50% loop), with duration scaled to the half
  // width so travel speed stays put for short or long phrases.
  const repeatsPerHalf = Math.max(
    3,
    Math.ceil(180 / Math.max(unit.length, 1)),
  );
  const durationSeconds = Math.max(
    14,
    Math.round(unit.length * repeatsPerHalf * 0.18),
  );
  const halves = [];
  for (let h = 0; h < 4; h += 1) {
    const spans = [];
    for (
      let i = 0;
      i < repeatsPerHalf;
      i += 1
    ) {
      spans.push(
        <span key={i} className={styles.unit}>
          {unit}
        </span>,
      );
    }
    halves.push(
      <div key={h} className={styles.half}>
        {spans}
      </div>,
    );
  }
  return (
    <div className={styles.root} aria-hidden="true">
      <div className={`${styles.band} ${styles.bandCross}`}>
        <div
          className={styles.track}
          style={{ animationDuration: `${durationSeconds}s` }}
        >
          {halves[0]}
          {halves[1]}
        </div>
      </div>
      <div className={`${styles.band} ${styles.bandMain}`}>
        <div
          className={styles.track}
          style={{ animationDuration: `${durationSeconds}s` }}
        >
          {halves[2]}
          {halves[3]}
        </div>
      </div>
    </div>
  );
}
