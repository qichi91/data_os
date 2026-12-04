function parsePlantumlCodeBlocks(
  plantumlServer = "http://www.plantuml.com/plantuml",
  htmlClass = "language-plantuml"
) {
  // 静的リストとして取得し、未処理（data-puml-parsed がない）要素のみ対象にする
  const codeBlocks = document.querySelectorAll(
    `code.${htmlClass}:not([data-puml-parsed="true"])`
  );

  for (let block_i = 0; block_i < codeBlocks.length; block_i++) {
    const block = codeBlocks[block_i];
    // 無限ループ防止のため、処理開始時点で即座にフラグを立てる
    block.setAttribute("data-puml-parsed", "true");

    let block_string = block.innerText;
    // UTF8
    block_string = unescape(encodeURIComponent(block_string));
    block.innerHTML =
      '<img src="' +
      plantumlServer +
      "/img/" +
      encode64(zip_deflate(block_string, 9)) +
      '">';
  }
}

// 1. 初回ページ表示時（F5リロード時）に実行
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", () => {
    parsePlantumlCodeBlocks();
  });
} else {
  parsePlantumlCodeBlocks();
}

// 2. リポジトリ内のファイルクリック遷移・プレビュータブ切り替え時に自動実行
const pumlObserver = new MutationObserver((mutations) => {
  for (const mutation of mutations) {
    if (mutation.addedNodes.length > 0) {
      parsePlantumlCodeBlocks();
      break;
    }
  }
});

pumlObserver.observe(document.body, {
  childList: true,
  subtree: true,
});
