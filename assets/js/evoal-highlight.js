/*
 * Syntax highlighting for EvoAl's languages.
 *
 * GitHub Pages builds the site in safe mode, so Rouge cannot get a lexer for EvoAl. Code
 * blocks marked as ```evoal are therefore highlighted here: comments, quoted names, annotations,
 * keywords and numbers get a span with a class that main.scss colours.
 */
(function () {
  var KEYWORDS = [
    'module', 'import', 'from', 'specify', 'problem', 'search', 'for', 'map', 'with', 'and',
    'minimise', 'maximise', 'given', 'configure', 'document', 'data', 'constraints', 'value',
    'quotient', 'cardinal', 'interval', 'ordinal', 'nominal', 'real', 'integer', 'boolean',
    'string', 'array', 'type', 'extends', 'abstract', 'final', 'instance', 'of', 'true',
    'false', 'const', 'enum', 'void', 'literal', 'expression'
  ];
  var TOKEN = new RegExp(
    '(\\/\\/[^\\n]*|\\/\\*[\\s\\S]*?\\*\\/)' +          // 1: comment
    "|('(?:[^'\\\\]|\\\\.)*'|\"(?:[^\"\\\\]|\\\\.)*\")" + // 2: quoted name or string
    '|(@[A-Za-z]+)' +                                    // 3: annotation
    '|\\b(' + KEYWORDS.join('|') + ')\\b' +              // 4: keyword
    '|(\\b\\d+(?:\\.\\d+)?(?:[eE][-+]?\\d+)?\\b)',        // 5: number
    'g');
  var CLASSES = [null, 'evoal-com', 'evoal-str', 'evoal-ann', 'evoal-kw', 'evoal-num'];

  function escape(text) {
    return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function highlight(code) {
    var text = code.textContent;
    var html = '';
    var last = 0;
    text.replace(TOKEN, function (match) {
      var offset = arguments[arguments.length - 2];
      var group = 1;
      while (group < CLASSES.length && arguments[group] === undefined) { group++; }
      html += escape(text.slice(last, offset));
      html += '<span class="' + CLASSES[group] + '">' + escape(match) + '</span>';
      last = offset + match.length;
      return match;
    });
    code.innerHTML = html + escape(text.slice(last));
  }

  // Kramdown writes <pre><code class="language-evoal">, Rouge wraps it in a div.language-evoal.
  document.querySelectorAll('code.language-evoal, .language-evoal code').forEach(function (code) {
    highlight(code);
    if (code.parentElement && code.parentElement.tagName === 'PRE') {
      code.parentElement.classList.add('evoal-code');
    }
  });
})();
