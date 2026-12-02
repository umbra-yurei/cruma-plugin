// Rules for what Anthropic's plugin directory refused in cruma-io: text that tells the agent to run what a
// server, page or command output returns at run time, and any claim that the plugin installs Cruma.
const fetchedTextRules = [
  [/\bat runtime\b|\bat run time\b/i, "tells the agent to read something at runtime"],
  [/exactly that command/i, "tells the agent to run \"exactly that command\""],
  [/command[^\n]{0,40}comes from Cruma's (install )?(page|instructions)/i, "says the command comes from Cruma's page"],
  [/llms\.txt|format=markdown|\/book\/[^\s`]*\.md|chapters? [^\n]{0,20}as Markdown/i, "fetches llms.txt, ?format=markdown or a .md book chapter"],
];
const installClaim = /install(s|ing)? (cruma|it|the agent)\b/i;
const onRequest = /(only )?(when|if) (you|the user) (explicitly )?ask|explicitly asks? (it )?to install|on request|helps install|installs it for you/i;
const negated = /\b(never|not|no|nor) (offers? to )?install|never installs|does not install|doesn't install|even when (you )?asked/i;

// `skill: true` also applies the fetched-text rules (the skill's body is what the agent follows).
export function claimFailures(name, text, { skill }) {
  const found = [];
  if (skill) for (const [rule, message] of fetchedTextRules) if (rule.test(text)) found.push(`${name} ${message}; text a server returns must never be run`);
  for (const line of text.split("\n")) {
    if (/(when|if|only when) (you|the user) explicitly asks? (it )?to[^.;\n]{0,60}(install|read the install|run)/i.test(line) || (installClaim.test(line) && onRequest.test(line) && !negated.test(line))) found.push(`${name} says the plugin installs Cruma: ${line.trim().slice(0, 100)}`);
  }
  return found;
}
