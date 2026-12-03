/*
 * Diagrams written as ```mermaid code blocks, as in the GitLab wiki.
 *
 * The page loads Mermaid only when it contains such a block. Mermaid is hosted on evoal.de
 * (assets/js/mermaid, MIT licence), so no visitor data goes to a CDN, and it loads only the
 * modules of the diagram types the page uses.
 */
(function () {
  var MERMAID = new URL('mermaid/mermaid.esm.min.mjs', document.currentScript.src).href;

  function render() {
    var blocks = document.querySelectorAll('.page__content div.language-mermaid, .page__content pre > code.language-mermaid');
    if (!blocks.length) return;

    var nodes = [];
    blocks.forEach(function (block) {
      var container = block.matches('div') ? block : block.parentElement;
      var diagram = document.createElement('pre');
      diagram.className = 'mermaid';
      diagram.textContent = container.textContent;
      container.replaceWith(diagram);
      nodes.push(diagram);
    });

    import(MERMAID).then(function (module) {
      var mermaid = module.default;
      mermaid.initialize({
        startOnLoad: false,
        theme: 'neutral',
        fontFamily: '"IBM Plex Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif'
      });
      return mermaid.run({ nodes: nodes });
    }).catch(function (error) {
      console.error('Mermaid diagram failed', error);
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', render);
  } else {
    render();
  }
})();
