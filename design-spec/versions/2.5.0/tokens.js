import { metrics as published } from '../2.4.0/tokens.js';

// SIMT Design 2.5.0 tokens: 2.4.0's, read from the frozen edition rather than
// copied, plus the delivery budgets as numbers.
//
// P09 and A11 carried their budgets inside the requirement sentence, so a
// machine reader had to parse prose to learn that a web app may ship 180 KiB
// of JavaScript and the agent brief quoted the sentence because there was
// nothing else to read. The numbers now live here, beside the web vitals they
// sit next to, and the two rules render their first sentence from them (S02).
// Units follow the convention of the metrics around them: in the key, so a
// value is never read without its unit. JavaScript and CSS are measured after
// gzip; fonts and hero media are measured as the files that ship.
export * from '../2.4.0/tokens.js';

export const metrics = {
  ...published,
  delivery: {
    webPage: { initialJsGzipKiB: 30, cssGzipKiB: 35, initialFontKiB: 120, initialHeroMediaKiB: 250 },
    webApp: { initialJsGzipKiB: 180, cssGzipKiB: 50, initialFontKiB: 120 },
  },
};
