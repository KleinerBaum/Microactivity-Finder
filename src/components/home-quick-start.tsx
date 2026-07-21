import {
  AGE_BANDS,
  AGE_BAND_LABELS,
  AVAILABLE_MINUTES,
  AVAILABLE_MINUTE_LABELS,
  SETTINGS,
  SETTING_LABELS,
} from "@/src/domain";

export function HomeQuickStart() {
  return (
    <form className="quick-start" action="/entdecken" method="get">
      <div className="quick-start__heading">
        <span className="quick-start__compass" aria-hidden="true">↗</span>
        <div>
          <p className="quick-start__kicker">Kurz auswählen</p>
          <h2>In 30 Sekunden zu eurer Idee</h2>
        </div>
      </div>

      <fieldset className="quick-start__group">
        <legend>Alter</legend>
        <div className="quick-start__choices quick-start__choices--age">
          {AGE_BANDS.map((value) => {
            const id = `quick-age-${value}`;
            return (
              <div key={value}>
                <input
                  className="quick-start__input"
                  id={id}
                  name="ageBand"
                  type="radio"
                  value={value}
                  required
                />
                <label className="quick-start__choice" htmlFor={id}>
                  <span className="quick-start__choice-icon" aria-hidden="true">●●</span>
                  {AGE_BAND_LABELS[value]}
                </label>
              </div>
            );
          })}
        </div>
      </fieldset>

      <div className="quick-start__row">
        <label className="quick-start__select-label" htmlFor="quick-minutes">
          Zeit
          <select id="quick-minutes" name="availableMinutes" defaultValue="" required>
            <option value="" disabled>Auswählen</option>
            {AVAILABLE_MINUTES.map((value) => (
              <option key={value} value={value}>{AVAILABLE_MINUTE_LABELS[value]}</option>
            ))}
          </select>
        </label>
      </div>

      <fieldset className="quick-start__group">
        <legend>Ort</legend>
        <div className="quick-start__choices quick-start__choices--setting">
          {SETTINGS.map((value) => {
            const id = `quick-setting-${value}`;
            return (
              <div key={value}>
                <input
                  className="quick-start__input"
                  id={id}
                  name="setting"
                  type="radio"
                  value={value}
                  required
                />
                <label className="quick-start__choice" htmlFor={id}>
                  {SETTING_LABELS[value]}
                </label>
              </div>
            );
          })}
        </div>
      </fieldset>

      <button className="button button--primary quick-start__submit" type="submit">
        Auswahl fortsetzen <span aria-hidden="true">→</span>
      </button>
      <p className="quick-start__note">
        Danach ergänzt ihr nur noch, wie viel Energie gerade da ist.
      </p>
    </form>
  );
}
