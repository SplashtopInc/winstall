import styles from "../../styles/homeAds/billCutAd.module.scss";
import FromSplashtopTag from "./fromSplashtopTag";

function Receipt() {
  return (
    <div className={styles.paper}>
      <div className={styles.head}>REMOTE ACCESS</div>
      <div className={styles.headSub}>annual license · per user</div>
      <hr />
      <div className={styles.item}>
        <i style={{ width: "44%" }} />
        <i style={{ width: "18%" }} />
      </div>
      <div className={styles.item}>
        <i style={{ width: "36%" }} />
        <i style={{ width: "14%" }} />
      </div>
      <div className={styles.item}>
        <i style={{ width: "52%" }} />
        <i style={{ width: "16%" }} />
      </div>
      <hr />
      <div className={styles.total}>
        <small>TOTAL</small>
        <b>$$$$</b>
      </div>
    </div>
  );
}

/**
 * billCut layout: scissors cut a "$$$$" bill in half, the right half drops
 * away and a stamp lands. Plays once. No real prices, no competitor logos.
 */
export default function BillCutAd({ ad, Cta }) {
  return (
    <div className={styles.root}>
      <FromSplashtopTag />
      <div className={styles.copy}>
        <h2 className={styles.title}>
          {ad.title}
          {ad.titleAccent ? <em className={styles.accent}>{ad.titleAccent}</em> : null}
        </h2>
        {ad.subtitle ? <p className={styles.subtitle}>{ad.subtitle}</p> : null}
        <Cta className={styles.cta} />
      </div>
      {ad.trademarkNote ? <p className={styles.note}>{ad.trademarkNote}</p> : null}
      <div className={styles.art} aria-hidden="true">
        <div className={styles.receipt}>
          <div className={`${styles.half} ${styles.left}`}>
            <Receipt />
          </div>
          <div className={`${styles.half} ${styles.right}`}>
            <Receipt />
          </div>
          <span className={styles.cut} />
          <span className={styles.scissors}>
            <svg viewBox="0 0 24 24" fill="none" stroke="#0a3e73" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="6" cy="6" r="3" />
              <circle cx="6" cy="18" r="3" />
              <path d="M20 4L8.12 15.88M14.47 14.48L20 20M8.12 8.12L12 12" />
            </svg>
          </span>
        </div>
        {ad.stamp ? (
          <span className={styles.stamp}>
            <span className={styles.stampSmall}>{ad.stamp.top}</span>
            <span className={styles.stampBig}>{ad.stamp.value}</span>
            <span className={styles.stampSmall}>{ad.stamp.bottom}</span>
          </span>
        ) : null}
      </div>
    </div>
  );
}
