/**
 * Bundled disposable/temporary email rejection (Phase 5 hardening).
 *
 * Pure data + checks, safe for browser and server. The domain list
 * ships with the repo (no third-party lookup service). A listed
 * domain blocks signup outright; subdomains of a listed domain are
 * blocked too. Also provided: canonical-email folding (plus-tags
 * stripped everywhere, dots removed for gmail/googlemail) used by
 * the multi-account flag scoring in lib/auth-guard.ts.
 */

const DISPOSABLE_DOMAINS = new Set([
  "mailinator.com", "mailinator.net", "mailinator2.com",
  "guerrillamail.com", "guerrillamail.net", "guerrillamail.org",
  "guerrillamailblock.com", "sharklasers.com", "grr.la",
  "10minutemail.com", "10minutemail.net", "10minuteemail.com",
  "tempmail.com", "temp-mail.org", "temp-mail.io", "tempail.com",
  "tempinbox.com", "tempinbox.net", "throwaway.email", "throwam.com",
  "yopmail.com", "yopmail.fr", "yopmail.net",
  "maildrop.cc", "getairmail.com", "mintemail.com", "mint-mail.com",
  "mytemp.email", "emailondeck.com", "emailondeck.net",
  "dispostable.com", "trashmail.com", "trashmail.de", "trashmail.net",
  "fakeinbox.com", "fakeinbox.net", "spam4.me", "spamex.com",
  "mohmal.com", "mohmal.net", "mohmal.tech",
  "harakirimail.com", "imgmail.net", "imgmail.com",
  "incognitomail.com", "jetable.org", "jetable.net", "jetable.com",
  "mailnull.com", "deadaddress.com", "discard.email", "discardmail.com",
  "discardmail.de", "tempomail.net", "tempomail.com",
  "safetymail.info", "kasmail.com", "wegwerfmail.de", "wegwerfmail.net",
  "wegwerfadresse.de", "einmalmail.de", "einmalmail.net",
  "burnermail.io", "emailfake.com", "emailfake.net",
  "fakemailgenerator.com", "garbage-mail.com", "garbageinbox.com",
  "getanemail.com", "ghostmail.com", "givememail.com",
  "hidemail.us", "inboxbear.com", "inboxclean.com",
  "mailexpire.com", "mailfreeonline.com", "mailin8r.com",
  "mailnesia.com", "mailsac.com", "mailshell.com",
  "oneoffmail.com", "one-time.email", "oneoffemail.com",
  "pancakemail.com", "pookmail.com", "proxymail.eu",
  "quickinbox.com", "rcpt.at", "regbypass.com", "regbypass.net",
  "selfdestructingmail.com", "spamfree24.de", "spamfree24.eu",
  "spammotel.com", "squizzy.de", "squizzy.net",
  "tempemail.net", "tempemail.com", "temptheweb.com",
  "throwawayinbox.com", "tmail.io", "tmpmail.net", "tmpmail.org",
  "trashymail.com", "trashymail.net", "uggsmash.com",
  "usafe.de", "wegmail.com", "wetemail.com", "wh4f.com",
  "willselfdestruct.com", "wuzupmail.net", "xagloo.com",
  "xyzfree.net", "yapped.net", "zippap.com", "z1p.biz",
  "0-mail.com", "0815.ru", "anonbox.net", "anonmails.de",
  "anonymbox.com", "armyspy.com", "bsnow.net", "burnthespam.com",
  "byteme.de", "cestou.com", "centermail.com", "centermail.net",
  "chamail.com", "chamail.net", "cheezyrewards.com",
  "cmail.net", "cool.fr.nf", "courriel.fr.nf", "crapmail.org",
  "cuvox.de", "dedroid.com", "despam.it", "despam.com",
  "dientu.cf", "disposableaddress.com", "disposableemail.net",
  "disposableemail.com", "disposeamail.com", "dodgit.com",
  "dodgit.org", "e-mail.com", "e-mail.org", "e4ward.com",
  "emailage.com", "emailbound.com", "emailcheat.com",
  "emaildinero.com", "emailga.me", "emailinbox.xyz",
  "emailmiser.com", "emailnator.com", "emailproxi.com",
  "emailrescue.com", "emailsaw.com", "emailsecure345.com",
  "emailservices.com", "emailshare.org", "emailsky.com",
  "emailsly.com", "emailsmarter.com", "emailspace.com",
  "emailthe.net", "emailto.com", "emailure.net",
  "emailwarden.com", "emailxfer.com", "emailzip.com",
  "emz.net", "ephemail.net", "evemail.com", "explodemail.com",
  "eyepaste.com", "fast-email.com", "fastmails.net",
  "filipinolover.com", "finalmail.net", "fizmail.com",
  "fizzmail.com", "fletten.com", "fletten.de",
  "flyspam.com", "for4mail.com", "fornow.de", "fornow.eu",
  "frootmail.com", "fsbmail.com", "fudgerub.com",
  "garbage-mail.de", "get2mail.fr", "getanyemail.com",
  "getmymail.net", "getnowtoday.com", "getreply.com",
  "givemawork.com", "givemethemail.com", "gmaildotmail.com",
  "gotmail.com", "gotmail.net", "gotmail.org", "gotmail.de",
  "gowebmail.com", "grokmail.com", "gsrv.de", "gsrv.eu",
  "guerrillamail.biz", "guerrillamail300.com", "guerrillamails.com",
  "guessmail.com", "hairdairy.com", "hairdairy.de", "hairdairy.net",
]);

function emailDomain(email: string): string {
  const at = email.lastIndexOf("@");
  return at === -1 ? "" : email.slice(at + 1).trim().toLowerCase();
}

/** True for a bundled disposable domain (or a subdomain of one). */
export function isDisposableEmail(email: string): boolean {
  const domain = emailDomain(email.trim().toLowerCase());
  if (!domain) return false;
  if (DISPOSABLE_DOMAINS.has(domain)) return true;
  const parts = domain.split(".");
  for (let i = 1; i < parts.length - 1; i += 1) {
    if (DISPOSABLE_DOMAINS.has(parts.slice(i).join("."))) return true;
  }
  return false;
}

/**
 * Fold alias/dot variants for duplicate detection:
 * - plus-tags stripped for every domain (name+tag@ -> name@)
 * - dots in the local part removed for gmail/googlemail only
 */
export function canonicalEmail(email: string): string {
  const normalized = email.trim().toLowerCase();
  const at = normalized.lastIndexOf("@");
  if (at === -1) return normalized;
  let local = normalized.slice(0, at);
  const domain = normalized.slice(at + 1);
  const plus = local.indexOf("+");
  if (plus !== -1) local = local.slice(0, plus);
  if (domain === "gmail.com" || domain === "googlemail.com") {
    local = local.replaceAll(".", "");
  }
  return local + "@" + domain;
}

/** True when the address uses a plus-tag or a gmail dot variant. */
export function hasEmailAliasVariant(email: string): boolean {
  const normalized = email.trim().toLowerCase();
  const at = normalized.lastIndexOf("@");
  if (at === -1) return false;
  const local = normalized.slice(0, at);
  const domain = normalized.slice(at + 1);
  if (local.includes("+")) return true;
  if ((domain === "gmail.com" || domain === "googlemail.com") && local.includes(".")) return true;
  return false;
}
