const res = await fetch("https://gaslampandtheorbs.co.uk/");
const html = await res.text();
const scripts = [...html.matchAll(/src="(\/assets\/[^"]+\.js)"/g)].map((m) => m[1]);
console.log("scripts", scripts);
const jsUrl = scripts[0] ? `https://gaslampandtheorbs.co.uk${scripts[0]}` : null;
if (!jsUrl) process.exit(1);
const js = await (await fetch(jsUrl)).text();
console.log("len", js.length);
for (const needle of [
  "Membership",
  "silver-remove-ads",
  "Silver Pocket",
  "Silver Emporium",
  "roamingNow",
  "MEMBERSHIP_WEEKLY",
  "member_orb",
  "applyRoamUserData",
]) {
  console.log(needle, js.includes(needle));
}
