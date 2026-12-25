/* Lightweight AI Streaming Text Renderer (smooth SSE buffer + minimal markdown + cursor state) */
const aiStreamApi = (() => {
  const activeStreams = new Map();

  function isElementNode(node) {
    return Boolean(node && (node.nodeType === 1 || (typeof Element !== 'undefined' && node instanceof Element)));
  }

  function nowMs() {
    if (typeof performance !== 'undefined' && typeof performance.now === 'function') {
      return performance.now();
    }
    return Date.now();
  }

  function isPrefixHold(str) {
    if (!str) return false;
    return str === '#' || str === '##' || str === '###' || str === '-' || str === '•' || str === '`' || str === '``';
  }

  function flattenReveals(node) {
    if (!node || !node.childNodes) return;
    const kids = [...node.childNodes];
    for (let i = 0; i < kids.length; i += 1) {
      const child = kids[i];
      if (child.nodeType === 1) {
        if (child.tagName === 'SPAN' && child.classList?.contains('kiln-ai-reveal')) {
          const textNode = document.createTextNode(child.textContent || '');
          node.insertBefore(textNode, child);
          child.remove();
        } else {
          flattenReveals(child);
        }
      }
    }
    if (typeof node.normalize === 'function') {
      node.normalize();
    }
  }

  function aiStream(container, options = {}) {
    if (!isElementNode(container)) return null;
    const prev = activeStreams.get(container);
    if (prev) prev.destroy();

    const opts = options && typeof options === 'object' ? options : {};
    const baseSpeed = typeof opts.speed === 'number' && opts.speed > 0 ? opts.speed : 36;
    const cursorMode = opts.cursor === 'bar' ? 'bar' : (opts.cursor === false ? false : 'dot');
    const onComplete = typeof opts.onComplete === 'function' ? opts.onComplete : null;

    container.classList.add('kiln-ai-stream');

    let pending = '';
    let active = false;
    let ended = false;
    let completed = false;
    let destroyed = false;
    let inThinking = false;
    let atLineStart = true;
    let currentBlock = null;
    let currentList = null;
    let inBold = false;
    let boldEl = null;
    let inCode = false;
    let codeEl = null;
    let inFence = false;
    let fenceCodeEl = null;
    let rafId = 0;
    let doneTimer = null;
    let lastTime = nowMs();
    let budget = 0;

    let cursorEl = null;
    if (cursorMode) {
      cursorEl = document.createElement('span');
      cursorEl.className = cursorMode === 'dot' ? 'kiln-ai-cursor kiln-ai-cursor--dot' : 'kiln-ai-cursor';
      cursorEl.setAttribute('aria-hidden', 'true');
    }

    function cancelLoops() {
      if (rafId && typeof window.cancelAnimationFrame === 'function') {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
      if (doneTimer != null) {
        window.clearTimeout(doneTimer);
        doneTimer = null;
      }
    }

    function ensureCursor() {
      if (!cursorEl) return;
      const target = (inCode && codeEl) ? codeEl : ((inBold && boldEl) ? boldEl : currentBlock);
      if (!target) return;
      if (cursorEl.parentNode !== target || target.lastChild !== cursorEl) {
        if (cursorEl.parentNode && cursorEl.parentNode !== target) {
          cursorEl.remove();
        }
        target.appendChild(cursorEl);
      }
    }

    function startBlock(tag) {
      if (tag === 'li') {
        if (!currentList) {
          currentList = document.createElement('ul');
          container.appendChild(currentList);
        }
        const li = document.createElement('li');
        currentList.appendChild(li);
        currentBlock = li;
      } else {
        currentList = null;
        const el = document.createElement(tag);
        container.appendChild(el);
        currentBlock = el;
      }
      inBold = false;
      boldEl = null;
      inCode = false;
      codeEl = null;
      ensureCursor();
    }

    function appendText(text, animate) {
      if (!text) return;
      if (!currentBlock) startBlock('p');
      const target = (inCode && codeEl) ? codeEl : ((inBold && boldEl) ? boldEl : currentBlock);
      const node = animate && !reducedMotion()
        ? (() => {
            const span = document.createElement('span');
            span.className = 'kiln-ai-reveal';
            span.textContent = text;
            return span;
          })()
        : document.createTextNode(text);
      if (cursorEl && cursorEl.parentNode === target) {
        target.insertBefore(node, cursorEl);
      } else {
        target.appendChild(node);
        ensureCursor();
      }
    }

    function finishOutput(immediate = false) {
      if (completed || destroyed) return;
      completed = true;
      active = false;
      cancelLoops();

      const finalizeDom = () => {
        if (destroyed) return;
        cursorEl?.remove();
        flattenReveals(container);
        if (onComplete) onComplete();
      };

      if (!immediate && cursorEl && cursorEl.parentNode && !reducedMotion() && typeof window.setTimeout === 'function') {
        cursorEl.classList.remove('is-streaming');
        cursorEl.classList.add('is-done');
        doneTimer = window.setTimeout(() => {
          doneTimer = null;
          finalizeDom();
        }, 220);
      } else {
        finalizeDom();
      }
    }

    function consumeChunk(maxChars, forceFlush) {
      let emitted = 0;
      const animate = !forceFlush;

      while (pending.length > 0 && (forceFlush || emitted < maxChars)) {
        if (pending[0] === '\r') {
          pending = pending.slice(1);
          continue;
        }
        if (pending[0] === '\n') {
          pending = pending.slice(1);
          if (inFence && fenceCodeEl) {
            fenceCodeEl.appendChild(document.createTextNode('\n'));
          } else {
            currentBlock = null;
            inBold = false;
            boldEl = null;
            inCode = false;
            codeEl = null;
          }
          atLineStart = true;
          continue;
        }

        if (atLineStart) {
          if (!forceFlush && !ended && (isPrefixHold(pending) || (pending.startsWith('```') && !pending.includes('\n')))) {
            break;
          }
          if (pending.startsWith('```')) {
            const nl = pending.indexOf('\n');
            if (nl === -1) {
              if (!forceFlush && !ended) break;
              pending = '';
            } else {
              pending = pending.slice(nl + 1);
            }
            if (!inFence) {
              inFence = true;
              currentList = null;
              inBold = false;
              boldEl = null;
              inCode = false;
              codeEl = null;
              const pre = document.createElement('pre');
              fenceCodeEl = document.createElement('code');
              pre.appendChild(fenceCodeEl);
              currentBlock = pre;
              container.appendChild(pre);
              ensureCursor();
            } else {
              inFence = false;
              fenceCodeEl = null;
              currentBlock = null;
            }
            atLineStart = true;
            continue;
          }
          if (inFence && fenceCodeEl) {
            atLineStart = false;
          } else {
            if (pending.startsWith('### ')) {
              pending = pending.slice(4);
              startBlock('h4');
              atLineStart = false;
              continue;
            }
            if (pending.startsWith('- ') || pending.startsWith('• ')) {
              pending = pending.slice(2);
              startBlock('li');
              atLineStart = false;
              continue;
            }
            startBlock('p');
            atLineStart = false;
          }
        }

        if (inFence && fenceCodeEl) {
          const nlIdx = pending.indexOf('\n');
          const crIdx = pending.indexOf('\r');
          let limit = pending.length;
          if (nlIdx >= 0) limit = Math.min(limit, nlIdx);
          if (crIdx >= 0) limit = Math.min(limit, crIdx);
          const take = forceFlush ? limit : Math.min(limit, Math.max(1, maxChars - emitted));
          const slice = pending.slice(0, take);
          pending = pending.slice(take);
          fenceCodeEl.appendChild(document.createTextNode(slice));
          emitted += slice.length;
          continue;
        }

        if (pending[0] === '`') {
          pending = pending.slice(1);
          if (!currentBlock) startBlock('p');
          if (!inCode) {
            inCode = true;
            codeEl = document.createElement('code');
            const host = (inBold && boldEl) ? boldEl : currentBlock;
            if (cursorEl && cursorEl.parentNode === host) {
              host.insertBefore(codeEl, cursorEl);
            } else {
              host.appendChild(codeEl);
            }
          } else {
            if (codeEl && !(codeEl.textContent || '')) {
              codeEl.remove();
            }
            inCode = false;
            codeEl = null;
          }
          ensureCursor();
          continue;
        }

        if (!inCode && pending[0] === '*') {
          if (pending.length === 1 && !forceFlush && !ended) {
            break;
          }
          if (pending.startsWith('**')) {
            pending = pending.slice(2);
            if (!currentBlock) startBlock('p');
            if (!inBold) {
              inBold = true;
              boldEl = document.createElement('strong');
              if (cursorEl && cursorEl.parentNode === currentBlock) {
                currentBlock.insertBefore(boldEl, cursorEl);
              } else {
                currentBlock.appendChild(boldEl);
              }
            } else {
              if (boldEl && !(boldEl.textContent || '')) {
                boldEl.remove();
              }
              inBold = false;
              boldEl = null;
            }
            ensureCursor();
            continue;
          }
          pending = pending.slice(1);
          appendText('*', animate);
          emitted += 1;
          continue;
        }

        if (forceFlush) {
          let take = 1;
          while (take < pending.length && pending[take] !== '\n' && pending[take] !== '\r' && pending[take] !== '`' && (inCode || pending[take] !== '*')) {
            take += 1;
          }
          const slice = pending.slice(0, take);
          pending = pending.slice(take);
          appendText(slice, false);
          emitted += slice.length;
        } else {
          const remain = Math.max(1, maxChars - emitted);
          let take = Math.min(remain, pending.length >= 60 ? 2 : 1, pending.length);
          for (let i = 0; i < take; i += 1) {
            const ch = pending[i];
            if (ch === '\n' || ch === '\r' || ch === '`' || (!inCode && ch === '*')) {
              take = i;
              break;
            }
          }
          if (take <= 0) {
            const ch = pending[0];
            pending = pending.slice(1);
            appendText(ch, animate);
            emitted += 1;
            continue;
          }
          const slice = pending.slice(0, take);
          pending = pending.slice(take);
          appendText(slice, animate);
          emitted += slice.length;
        }
      }

      if (cursorEl) {
        cursorEl.classList.toggle('is-streaming', emitted > 0);
      }
      return emitted;
    }

    function scheduleLoop() {
      if (destroyed || completed || rafId) return;
      if (reducedMotion() || typeof window.requestAnimationFrame !== 'function') {
        consumeChunk(Infinity, ended);
        if (ended && pending.length === 0) finishOutput();
        return;
      }
      lastTime = nowMs();
      rafId = window.requestAnimationFrame(tick);
    }

    function tick(now) {
      rafId = 0;
      if (destroyed || completed) return;
      const cur = typeof now === 'number' ? now : nowMs();
      const dt = Math.min(Math.max(0.008, (cur - lastTime) / 1000), 0.06);
      lastTime = cur;

      if (pending.length > 0) {
        const rate = Math.min(75, baseSpeed + Math.max(0, pending.length - 40) * 0.8);
        budget += rate * dt;
        const count = Math.floor(budget);
        if (count > 0) {
          const emitted = consumeChunk(count, false);
          budget -= emitted;
          if (emitted === 0) budget = 0;
        }
      } else if (cursorEl) {
        cursorEl.classList.remove('is-streaming');
      }

      const waitingPrefix = !ended && (
        (atLineStart && (isPrefixHold(pending) || (pending.startsWith('```') && !pending.includes('\n'))))
        || (!inCode && !inFence && pending === '*')
      );
      if (pending.length > 0 && !waitingPrefix) {
        rafId = window.requestAnimationFrame(tick);
      } else if (ended && pending.length === 0) {
        finishOutput();
      }
    }

    function clear() {
      if (destroyed) return;
      cancelLoops();
      pending = '';
      active = false;
      ended = false;
      completed = false;
      inThinking = false;
      inFence = false;
      fenceCodeEl = null;
      atLineStart = true;
      currentBlock = null;
      currentList = null;
      inBold = false;
      boldEl = null;
      inCode = false;
      codeEl = null;
      budget = 0;
      if (cursorEl) {
        cursorEl.classList.remove('is-streaming', 'is-done');
      }
      container.replaceChildren();
    }

    function thinking(text) {
      if (destroyed) return ctrl;
      clear();
      active = true;
      inThinking = true;
      const row = document.createElement('p');
      const shimmer = document.createElement('span');
      shimmer.className = 'kiln-ai-shimmer';
      shimmer.textContent = typeof text === 'string' && text.trim() ? text.trim() : t('aiStageDefaultStep', sourceRoot(container));
      row.appendChild(shimmer);
      container.appendChild(row);
      return ctrl;
    }

    function push(chunk) {
      if (destroyed || chunk == null) return ctrl;
      const str = String(chunk);
      if (!str) return ctrl;
      if (inThinking) {
        container.replaceChildren();
        inThinking = false;
        currentBlock = null;
        currentList = null;
        atLineStart = true;
        inBold = false;
        boldEl = null;
        inCode = false;
        codeEl = null;
      }
      if (completed) {
        cancelLoops();
        completed = false;
        ended = false;
        cursorEl?.classList.remove('is-done');
      }
      active = true;
      pending += str;
      scheduleLoop();
      return ctrl;
    }

    function end() {
      if (destroyed) return ctrl;
      ended = true;
      if (inThinking && !pending) {
        container.replaceChildren();
        inThinking = false;
      }
      if (pending.length === 0) {
        finishOutput();
      } else {
        scheduleLoop();
      }
      return ctrl;
    }

    function flush() {
      if (destroyed) return ctrl;
      cancelLoops();
      ended = true;
      if (inThinking && !pending) {
        container.replaceChildren();
        inThinking = false;
      }
      consumeChunk(Infinity, true);
      pending = '';
      finishOutput(true);
      return ctrl;
    }

    function destroy() {
      if (destroyed) return;
      destroyed = true;
      active = false;
      cancelLoops();
      cursorEl?.remove();
      flattenReveals(container);
      if (activeStreams.get(container) === entry) {
        activeStreams.delete(container);
      }
    }

    const ctrl = {
      element: container,
      thinking,
      push,
      end,
      flush,
      clear,
      destroy,
      isStreaming: () => Boolean(active && !completed && !destroyed),
    };

    const entry = { container, source: sourceRoot(container), destroy };
    activeStreams.set(container, entry);

    if (typeof opts.thinking === 'string' && opts.thinking.trim()) {
      thinking(opts.thinking);
    }

    return ctrl;
  }

  registerCleanup((scope) => {
    if (!activeStreams.size) return;
    [...activeStreams.values()].forEach((entry) => {
      if (scope === null) {
        if (!entry.container?.isConnected || (entry.source && !entry.source.isConnected)) {
          entry.destroy();
        }
        return;
      }
      if (
        scope === entry.container
        || scope === entry.source
        || scope.contains?.(entry.container)
        || (entry.source && scope.contains?.(entry.source))
      ) {
        entry.destroy();
      }
    });
  });

  return aiStream;
})();
