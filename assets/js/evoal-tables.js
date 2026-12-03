/* Width of tables in the content column.

   A table whose natural width is more than half of the column is stretched to the column's full
   width; a narrower table keeps its natural width. A table wider than the column keeps the theme's
   behaviour and scrolls sideways. The rule is applied again when the window changes its size. */
(function () {
  "use strict";

  var STRETCH_FROM = 0.5;

  function layout() {
    var tables = document.querySelectorAll(".page__content table");

    Array.prototype.forEach.call(tables, function (table) {
      table.classList.remove("table--stretch");

      var row = table.querySelector("tr");
      if (!row || !table.parentElement) { return; }

      // The theme shows a table as a block of the column's width; the rows have the width of the
      // table's content.
      var natural = row.getBoundingClientRect().width;
      var column = table.parentElement.clientWidth;

      if (natural > STRETCH_FROM * column && natural < column) {
        table.classList.add("table--stretch");
      }
    });
  }

  var pending = false;

  function schedule() {
    if (pending) { return; }
    pending = true;
    window.requestAnimationFrame(function () {
      pending = false;
      layout();
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", layout);
  } else {
    layout();
  }

  // Web fonts change the widths once they are loaded.
  window.addEventListener("load", schedule);
  window.addEventListener("resize", schedule);
})();
