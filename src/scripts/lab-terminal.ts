interface TerminalPayload {
  alias: string;
  legalName: string;
  school: string;
  location: string;
  graduation: string;
  email: string;
  github: string;
  discord: string;
  ojt: string;
  stack: { label: string; items: string[] }[];
  projects: { name: string; meta: string }[];
  certs: string[];
  involvement: string[];
}

const COMMANDS = [
  'help',
  'whoami',
  'neofetch',
  'stack',
  'projects',
  'certs',
  'contact',
  'resume',
  'jaws',
  'clear',
] as const;

function initLabTerminal(): void {
  const root = document.querySelector<HTMLElement>('[data-lab-term]');
  if (!root) return;

  const payloadEl = root.querySelector<HTMLScriptElement>('[data-lab-term-payload]');
  const outputEl = root.querySelector<HTMLElement>('[data-term-output]');
  const form = root.querySelector<HTMLFormElement>('[data-term-form]');
  const input = root.querySelector<HTMLInputElement>('[data-term-input]');
  const clearBtn = root.querySelector<HTMLButtonElement>('[data-term-clear]');
  const quickBtns = Array.from(root.querySelectorAll<HTMLButtonElement>('[data-term-run]'));

  if (!payloadEl || !outputEl || !form || !input) return;

  let data: TerminalPayload;
  try {
    data = JSON.parse(payloadEl.textContent || '{}') as TerminalPayload;
  } catch {
    return;
  }

  const history: string[] = [];
  let historyIdx = -1;

  function appendLine(text: string, variant: 'normal' | 'accent' | 'muted' | 'cmd' | 'pre' = 'normal'): void {
    const el = document.createElement(variant === 'pre' ? 'pre' : 'p');
    el.className = `lab-term__line lab-term__line--${variant}`;
    el.textContent = text;
    outputEl!.appendChild(el);
    outputEl!.scrollTop = outputEl!.scrollHeight;
  }

  function runCommand(raw: string): void {
    const cmd = raw.trim().toLowerCase();
    if (!cmd) return;

    history.push(cmd);
    historyIdx = history.length;
    appendLine(`${data.alias}@sti:~$ ${cmd}`, 'cmd');

    switch (cmd) {
      case 'help':
        appendLine('Available commands:', 'accent');
        appendLine('  whoami     — developer profile & location');
        appendLine('  neofetch   — system spec sheet with hammerhead ASCII');
        appendLine('  stack      — languages, frameworks, databases & tools');
        appendLine('  projects   — capstone & academic software builds');
        appendLine('  certs      — training, awards & campus involvement');
        appendLine('  contact    — direct email, GitHub & Discord');
        appendLine('  resume     — open live-synced printable resume (/resume)');
        appendLine('  jaws       — summon the CRT Gatekeeper (JAWS.SYS)');
        appendLine('  clear      — clear terminal output');
        break;

      case 'whoami':
        appendLine(`${data.legalName} (@${data.alias})`, 'accent');
        appendLine(`Aspiring Software Engineer · BSIT at ${data.school} (Expected ${data.graduation})`);
        appendLine(`Based in ${data.location}`);
        appendLine(`Turning complex problems into clean, thoughtful systems — leveraging AI as a development tool.`);
        break;

      case 'neofetch':
        appendLine(
          [
            `   __        __    ${data.alias}@sti`,
            `  (  \\______/  )   --------------------------`,
            `   \\__    __/      Name:   ${data.legalName}`,
            `      |  |         Role:   Aspiring Software Engineer`,
            `    _/    \\_       School: ${data.school}`,
            `   /  /||\\  \\      Grad:   BSIT · ${data.graduation}`,
            `     / || \\        Base:   ${data.location}`,
            `       /\\          Stack:  PHP · MySQL · TS · Java`,
            `      /  \\         OJT:    ${data.ojt}`,
          ].join('\n'),
          'pre'
        );
        break;

      case 'stack':
        appendLine('Tech Arsenal:', 'accent');
        data.stack.forEach((cat) => {
          appendLine(`  ${cat.label}: ${cat.items.join(', ')}`);
        });
        break;

      case 'projects':
        appendLine('Projects:', 'accent');
        data.projects.forEach((p, idx) => {
          appendLine(`  0${idx + 1}. ${p.name}`);
          appendLine(`      ${p.meta}`, 'muted');
        });
        break;

      case 'certs':
        appendLine('Certifications & Involvement:', 'accent');
        data.certs.forEach((c) => appendLine(`  • ${c}`));
        data.involvement.forEach((i) => appendLine(`  • ${i}`));
        break;

      case 'contact':
        appendLine('Direct Coordinates:', 'accent');
        appendLine(`  Email:   ${data.email}`);
        appendLine(`  GitHub:  ${data.github}`);
        appendLine(`  Discord: ${data.discord}`);
        appendLine(`  OJT:     ${data.ojt}`);
        break;

      case 'resume':
        appendLine('Opening /resume...', 'accent');
        window.setTimeout(() => {
          window.location.href = '/resume';
        }, 260);
        break;

      case 'jaws': {
        appendLine('WARNING: rupturing glass buffer — waking JAWS.SYS...', 'accent');
        const gateBtn = document.querySelector<HTMLButtonElement>('[data-summon-gatekeeper]');
        window.setTimeout(() => gateBtn?.click(), 240);
        break;
      }

      case 'clear':
        outputEl!.innerHTML = '';
        break;

      default:
        appendLine(`bash: ${cmd}: command not found — try 'help'`, 'muted');
        break;
    }
  }

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const val = input.value;
    input.value = '';
    runCommand(val);
  });

  input.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowUp') {
      if (history.length === 0) return;
      e.preventDefault();
      historyIdx = Math.max(0, historyIdx - 1);
      input.value = history[historyIdx] ?? '';
    } else if (e.key === 'ArrowDown') {
      if (history.length === 0) return;
      e.preventDefault();
      historyIdx = Math.min(history.length, historyIdx + 1);
      input.value = history[historyIdx] ?? '';
    } else if (e.key === 'Tab') {
      const partial = input.value.trim().toLowerCase();
      if (!partial) return;
      const match = COMMANDS.find((c) => c.startsWith(partial));
      if (match) {
        e.preventDefault();
        input.value = match;
      }
    }
  });

  clearBtn?.addEventListener('click', () => {
    outputEl.innerHTML = '';
    input.focus();
  });

  quickBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const cmd = btn.dataset.termRun ?? '';
      if (cmd) runCommand(cmd);
    });
  });

  // Clicking the terminal output focuses the prompt cleanly
  outputEl.addEventListener('click', () => {
    if (window.getSelection()?.toString()) return;
    input.focus();
  });
}

initLabTerminal();
