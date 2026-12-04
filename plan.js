function getPumlLightbox() {
  let overlay = document.getElementById("puml-lightbox-overlay");
  if (overlay) return overlay;

  // ズーム・移動の状態管理
  const state = { scale: 1, x: 0, y: 0, isDragging: false, startX: 0, startY: 0 };

  overlay = document.createElement("div");
  overlay.id = "puml-lightbox-overlay";
  Object.assign(overlay.style, {
    display: "none",
    position: "fixed",
    inset: "0",
    backgroundColor: "rgba(0, 0, 0, 0.8)",
    zIndex: "99999",
    justifyContent: "center",
    alignItems: "center",
    overflow: "hidden",
    userSelect: "none"
  });

  // 操作ガイドとリセットボタン用のツールバー
  const toolbar = document.createElement("div");
  Object.assign(toolbar.style, {
    position: "fixed",
    bottom: "20px",
    left: "50%",
    transform: "translateX(-50%)",
    backgroundColor: "rgba(30, 30, 30, 0.9)",
    color: "#ffffff",
    padding: "8px 16px",
    borderRadius: "20px",
    fontSize: "13px",
    display: "flex",
    gap: "12px",
    alignItems: "center",
    zIndex: "100000",
    boxShadow: "0 2px 10px rgba(0,0,0,0.5)"
  });

  const hintText = document.createElement("span");
  hintText.textContent = "ホイール: 拡縮 / ドラッグ: 移動 / 背景クリック・Esc: 閉じる";

  const resetBtn = document.createElement("button");
  resetBtn.type = "button";
  resetBtn.textContent = "100%に戻す";
  Object.assign(resetBtn.style, {
    backgroundColor: "#4a90e2",
    color: "#ffffff",
    border: "none",
    borderRadius: "4px",
    padding: "4px 10px",
    cursor: "pointer",
    fontSize: "12px"
  });

  toolbar.appendChild(hintText);
  toolbar.appendChild(resetBtn);

  const modalImg = document.createElement("img");
  modalImg.id = "puml-lightbox-img";
  Object.assign(modalImg.style, {
    maxWidth: "90vw",
    maxHeight: "85vh",
    backgroundColor: "#ffffff",
    padding: "16px",
    borderRadius: "6px",
    boxShadow: "0 8px 32px rgba(0, 0, 0, 0.5)",
    cursor: "grab",
    transformOrigin: "center center",
    transition: "transform 0.05s ease-out"
  });

  function updateTransform() {
    modalImg.style.transform = `translate(${state.x}px, ${state.y}px) scale(${state.scale})`;
  }

  function resetTransform() {
    state.scale = 1;
    state.x = 0;
    state.y = 0;
    updateTransform();
  }

  // 外部から開くとき用にリセット関数を保持
  overlay.resetPumlZoom = resetTransform;

  // ボタンクリックでリセット（背景クリック扱いにしない）
  resetBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    resetTransform();
  });
  toolbar.addEventListener("click", (e) => e.stopPropagation());

  // 1. マウスホイールで拡大・縮小（0.2倍 〜 8倍）
  overlay.addEventListener(
    "wheel",
    (e) => {
      e.preventDefault();
      const zoomFactor = e.deltaY < 0 ? 1.15 : 0.87;
      state.scale = Math.min(Math.max(0.2, state.scale * zoomFactor), 8);
      updateTransform();
    },
    { passive: false }
  );

  // 2. ドラッグで移動
  modalImg.addEventListener("mousedown", (e) => {
    e.preventDefault();
    e.stopPropagation();
    state.isDragging = true;
    state.startX = e.clientX - state.x;
    state.startY = e.clientY - state.y;
    modalImg.style.cursor = "grabbing";
    modalImg.style.transition = "none"; // ドラッグ中は遅延なし
  });

  window.addEventListener("mousemove", (e) => {
    if (!state.isDragging) return;
    state.x = e.clientX - state.startX;
    state.y = e.clientY - state.startY;
    updateTransform();
  });

  window.addEventListener("mouseup", () => {
    if (!state.isDragging) return;
    state.isDragging = false;
    modalImg.style.cursor = "grab";
    modalImg.style.transition = "transform 0.05s ease-out";
  });

  // 画像上の単純クリックでは閉じないようにする
  modalImg.addEventListener("click", (e) => e.stopPropagation());

  // 背景クリックまたは Esc キーで閉じる
  overlay.addEventListener("click", () => {
    overlay.style.display = "none";
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && overlay.style.display === "flex") {
      overlay.style.display = "none";
    }
  });

  overlay.appendChild(modalImg);
  overlay.appendChild(toolbar);
  document.body.appendChild(overlay);

  return overlay;
}

function parsePlantumlCodeBlocks(
  plantumlServer = "http://www.plantuml.com/plantuml",
  htmlClass = "language-plantuml"
) {
  const codeBlocks = document.querySelectorAll(
    `code.${htmlClass}:not([data-puml-parsed="true"])`
  );

  for (let block_i = 0; block_i < codeBlocks.length; block_i++) {
    const block = codeBlocks[block_i];
    block.setAttribute("data-puml-parsed", "true");

    let block_string = block.innerText;
    block_string = unescape(encodeURIComponent(block_string));

    const imgUrl =
      plantumlServer + "/svg/" + encode64(zip_deflate(block_string, 9));

    const img = document.createElement("img");
    img.src = imgUrl;
    img.alt = "PlantUML Diagram";
    img.title = "クリックで拡大表示（ホイールで拡縮・ドラッグで移動）";
    Object.assign(img.style, {
      cursor: "zoom-in",
      maxWidth: "100%"
    });

    img.addEventListener("click", () => {
      const overlay = getPumlLightbox();
      const modalImg = document.getElementById("puml-lightbox-img");
      modalImg.src = imgUrl;
      overlay.resetPumlZoom();
      overlay.style.display = "flex";
    });

    block.innerHTML = "";
    block.appendChild(img);
  }
}
