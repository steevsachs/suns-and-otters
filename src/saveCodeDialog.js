const DIALOG_CLASS = 'save-code-dialog';

const STYLE = `
.${DIALOG_CLASS} { position: fixed; inset: 0; display: flex; align-items: center; justify-content: center; background: #2a1638cc; z-index: 5; font: 15px/1.3 monospace; -webkit-user-select: text; user-select: text; }
.${DIALOG_CLASS} .card { width: min(92vw, 480px); background: #ffeaf6; color: #5a2f5f; border: 3px solid #5a1f55; border-radius: 12px; padding: 14px; box-sizing: border-box; display: flex; flex-direction: column; gap: 8px; }
.${DIALOG_CLASS} h2 { margin: 0; font-size: 18px; }
.${DIALOG_CLASS} textarea { width: 100%; box-sizing: border-box; height: 6.5em; font: 12px monospace; word-break: break-all; border: 2px solid #b98cff; border-radius: 8px; padding: 6px; background: #fff; color: #3b2346; -webkit-user-select: text; user-select: text; }
.${DIALOG_CLASS} .row { display: flex; gap: 8px; }
.${DIALOG_CLASS} button { flex: 1; font: inherit; font-weight: bold; padding: 10px; border-radius: 8px; border: 2px solid #5a1f55; background: #ffd34a; color: #5a1f55; }
.${DIALOG_CLASS} button.pink { background: #ff8fc8; }
.${DIALOG_CLASS} .status { min-height: 1.3em; font-size: 13px; }
`;

function installStyle() {
  if (document.getElementById(DIALOG_CLASS)) return;
  const style = document.createElement('style');
  style.id = DIALOG_CLASS;
  style.textContent = STYLE;
  document.head.append(style);
}

export const isInsideSaveCodeDialog = (target) => !!target?.closest?.(`.${DIALOG_CLASS}`);

async function copyText(textarea) {
  try {
    await navigator.clipboard.writeText(textarea.value);
    return true;
  } catch {
    textarea.focus();
    textarea.setSelectionRange(0, textarea.value.length);
    return document.execCommand('copy');
  }
}

function element(tag, props = {}, children = []) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
}

export function openSaveCodeDialog({ title, code, overwriteWarning, onRestore, onClose }) {
  installStyle();
  const status = element('div', { className: 'status' });
  const codeBox = code && element('textarea', { readOnly: true, value: code });
  const pasteBox = element('textarea', { placeholder: 'PASTE A SAVE CODE HERE' });
  const copyButton = code && element('button', { textContent: 'COPY CODE' });
  const restoreButton = element('button', { textContent: 'RESTORE', className: 'pink' });
  const closeButton = element('button', { textContent: 'CLOSE' });
  let restoreArmed = false;

  const overlay = element('div', { className: DIALOG_CLASS }, [
    element('div', { className: 'card' }, [
      element('h2', { textContent: title }),
      ...(code ? [element('div', { textContent: 'SAVE CODE' }), codeBox, element('div', { className: 'row' }, [copyButton])] : []),
      element('div', { textContent: 'RESTORE FROM CODE' }),
      pasteBox,
      status,
      element('div', { className: 'row' }, [restoreButton, closeButton]),
    ]),
  ]);

  const close = () => {
    overlay.remove();
    onClose?.();
  };

  copyButton?.addEventListener('click', async () => {
    status.textContent = (await copyText(codeBox)) ? 'COPIED!' : 'SELECT THE CODE AND COPY IT';
  });
  pasteBox.addEventListener('input', () => {
    restoreArmed = false;
    restoreButton.textContent = 'RESTORE';
  });
  restoreButton.addEventListener('click', () => {
    if (overwriteWarning && !restoreArmed) {
      restoreArmed = true;
      restoreButton.textContent = 'TAP TO OVERWRITE';
      status.textContent = overwriteWarning;
      return;
    }
    if (onRestore(pasteBox.value)) close();
    else status.textContent = 'THAT CODE DID NOT WORK. CHECK IT WAS COPIED FULLY.';
  });
  closeButton.addEventListener('click', close);
  document.body.append(overlay);
  return close;
}
