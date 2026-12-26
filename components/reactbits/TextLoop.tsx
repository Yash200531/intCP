import styles from './TextLoop.module.css';

/**
 * TextLoop - own-code tape strip inspired by the React Bits tape
 * preset, sized down for Let's Talk: two crossing bands with one
 * short phrase travelling in opposite directions. Decorative and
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
  const halves = [];
  for (let h = 0; h < 4; h += 1) {
    const spans = [];
    for (
      let i = 0;
      i < 10;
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
        <div className={styles.track}>
          {halves[0]}
          {halves[1]}
        </div>
      </div>
      <div className={`${styles.band} ${styles.bandMain}`}>
        <div className={styles.track}>
          {halves[2]}
          {halves[3]}
        </div>
      </div>
    </div>
  );
}
