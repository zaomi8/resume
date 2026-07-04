// Scene2 project cards and detail overlay. Add new projects by appending here.
const projects = [
  {
    id: "unity-2d-game",
    title: "Unity 自研 2D 独立小游戏",
    type: "游戏开发",
    description: "课余自主学习游戏开发相关教程，从零独立完成一款 2D 休闲小游戏。",
    summary: "从零搭建完整游戏框架，实现角色移动、跳跃、攻击等核心玩法。",
    background: "课余自主学习游戏开发相关教程，从零独立完成一款 2D 休闲小游戏。完整负责场景搭建、角色逻辑编写、粒子特效制作、UI 血条交互、重生点系统开发，具备完整可运行成品。",
    features: ["场景搭建", "角色逻辑", "粒子特效", "UI 交互", "重生系统"],
    role: ["独立开发", "场景设计", "逻辑编写", "特效制作"],
    tech: ["Unity", "C#", "2D Game", "Particle System"],
    tags: ["Unity", "游戏开发", "2D"],
    status: "Completed",
    image: "/projects/modeling-sword.png",
    video: "/projects/2d-pixel-game.mp4",
    gallery: [],
    demoUrl: "",
    githubUrl: "",
    demoAvailable: false,
    githubPublic: false
  },
  {
    id: "team-ip-design",
    title: "团队原创 IP 形象设计",
    type: "IP 设计",
    description: "以项目组长身份牵头打造原创数字 IP 形象，统筹组员完成 IP 人设设定、三视图绘制、衍生视觉物料制作。",
    summary: "原创数字 IP 形象全案设计，涵盖人设、三视图、衍生物料。",
    background: "以项目组长身份牵头打造原创数字 IP 形象，统筹组员完成 IP 人设设定、三视图绘制、衍生视觉物料制作。负责 IP 整体视觉风格把控、对外成果汇报。",
    features: ["IP 人设设定", "三视图绘制", "衍生物料制作", "视觉风格把控", "成果汇报"],
    role: ["项目组长", "视觉总监", "对外汇报"],
    tech: ["IP 设计", "视觉设计", "团队管理"],
    tags: ["IP 设计", "视觉设计", "团队项目"],
    status: "Completed",
    image: "/projects/video-cover-overview.png",
    gallery: [],
    demoUrl: "",
    githubUrl: "",
    demoAvailable: false,
    githubPublic: false
  },
  {
    id: "video-cover-design",
    title: "社团视频号封面设计",
    type: "视觉设计",
    description: "独立完成 AI 数字人协会对外接待视频号封面设计，方案通过社团负责人审核定稿。",
    summary: "视频号封面设计方案，包含原版设计与正式通过版本。",
    background: "独立完成 AI 数字人协会对外接待视频号封面设计，方案通过社团负责人审核定稿，用于社团访客接待线下物料等使用。",
    features: ["封面设计", "方案审核", "物料制作", "视觉优化"],
    role: ["独立设计", "方案定稿"],
    tech: ["视觉设计", "视频封面", "平面设计"],
    tags: ["视觉设计", "封面", "平面"],
    status: "Completed",
    image: "/projects/video-cover-original.png",
    gallery: ["/projects/video-cover-original.png", "/projects/video-cover-overview.png"],
    demoUrl: "",
    githubUrl: "",
    demoAvailable: false,
    githubPublic: false
  },
  {
    id: "3d-modeling-works",
    title: "3D 建模作品",
    type: "三维建模",
    description: "运用 3DMax 软件独立完成多款建模作品，涵盖游戏道具、建筑场景等。",
    summary: "多款 3D 建模作品展示，包括古剑、城墙城楼、角色模型等。",
    background: "运用 3DMax 软件独立完成多款建模作品，涵盖游戏道具、建筑场景等，展现扎实的三维建模能力与艺术审美。",
    features: ["游戏道具建模", "建筑场景建模", "角色模型", "材质渲染"],
    role: ["独立建模", "材质设计"],
    tech: ["3DMax", "三维建模", "材质渲染"],
    tags: ["3DMax", "建模", "三维"],
    status: "Completed",
    image: "/projects/modeling-city-wall.png",
    gallery: ["/projects/modeling-sword.png", "/projects/modeling-city-wall.png", "/projects/modeling-minion.png"],
    demoUrl: "",
    githubUrl: "",
    demoAvailable: false,
    githubPublic: false
  }
];

let activeProject = null;
let isAnimating = false;
let modalElements = {};

function initProjectCards() {
  modalElements = {
    overlay: document.getElementById("projectModal"),
    backdrop: document.getElementById("projectModalBackdrop") || document.querySelector(".project-modal-backdrop"),
    card: document.getElementById("projectModalCard"),
    closeBtn: document.getElementById("projectModalClose"),
    closeTextBtn: document.getElementById("projectModalCloseText"),
    media: document.getElementById("projectModalMedia"),
    type: document.getElementById("projectModalType"),
    title: document.getElementById("projectModalTitle"),
    summary: document.getElementById("projectModalSummary"),
    background: document.getElementById("projectModalBackground"),
    features: document.getElementById("projectModalFeatures"),
    role: document.getElementById("projectModalRole"),
    tech: document.getElementById("projectModalTech"),
    status: document.getElementById("projectModalStatus"),
    demo: document.getElementById("projectModalDemo"),
    github: document.getElementById("projectModalGithub")
  };

  if (!modalElements.overlay || !modalElements.card) return;

  if (modalElements.overlay.parentElement !== document.body) {
    document.body.appendChild(modalElements.overlay);
  }

  renderProjectCards();
  bindCardEvents();
  bindModalEvents();
}

function renderProjectCards() {
  const grid = document.querySelector(".project-cards-grid");
  if (!grid) return;

  grid.innerHTML = projects.map((project) => `
    <article class="project-card" data-project-id="${project.id}">
      <div class="project-image-wrap">
        <img class="project-card-image" src="${project.image}" alt="${project.title}">
      </div>
      <div class="project-card-info">
        <h3 class="project-card-title">${project.title}</h3>
        <p class="project-card-description">${project.description}</p>
        <div class="project-tags">
          ${project.tags.map((tag) => `<span>${tag}</span>`).join("")}
        </div>
      </div>
    </article>
  `).join("");
}

function bindCardEvents() {
  document.querySelectorAll(".project-card").forEach((card) => {
    card.addEventListener("click", handleCardClick);
    card.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        handleCardClick(event);
      }
    });
    card.tabIndex = 0;
    card.setAttribute("role", "button");
    card.setAttribute("aria-haspopup", "dialog");
  });
}

function bindModalEvents() {
  modalElements.backdrop?.addEventListener("click", closeProjectModal);
  modalElements.closeBtn?.addEventListener("click", closeProjectModal);
  modalElements.closeTextBtn?.addEventListener("click", closeProjectModal);
  modalElements.demo?.addEventListener("click", handlePlaceholderLink);
  modalElements.github?.addEventListener("click", handlePlaceholderLink);
  modalElements.card.addEventListener("click", (event) => event.stopPropagation());
  modalElements.card.addEventListener("wheel", (event) => event.stopPropagation(), { passive: true });
  modalElements.card.addEventListener("touchstart", (event) => event.stopPropagation(), { passive: true });
  modalElements.card.addEventListener("touchend", (event) => event.stopPropagation(), { passive: true });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && activeProject) closeProjectModal();
  });
}

function handlePlaceholderLink(event) {
  const target = event.currentTarget;
  const href = target.getAttribute("href");
  if (target.classList.contains("is-disabled") || target.getAttribute("aria-disabled") === "true" || !href || href === "#") {
    event.preventDefault();
  }
}

function handleCardClick(event) {
  if (isAnimating || activeProject) return;
  const project = projects.find((item) => item.id === String(event.currentTarget.dataset.projectId));
  if (!project) return;
  openProjectModal(project);
}

function openProjectModal(project) {
  isAnimating = true;
  activeProject = project;
  renderProject(project);

  document.body.classList.add("project-detail-open");
  modalElements.overlay.style.display = "grid";
  modalElements.overlay.setAttribute("aria-hidden", "false");
  modalElements.card.scrollTop = 0;

  requestAnimationFrame(() => {
    modalElements.overlay.classList.add("is-open");
    modalElements.card.focus({ preventScroll: true });
  });

  setTimeout(() => {
    isAnimating = false;
  }, 360);
}

function closeProjectModal() {
  if (isAnimating || !activeProject) return;
  isAnimating = true;
  modalElements.overlay.classList.remove("is-open");
  modalElements.overlay.classList.add("is-closing");

  setTimeout(() => {
    modalElements.overlay.classList.remove("is-closing");
    modalElements.overlay.style.display = "none";
    modalElements.overlay.setAttribute("aria-hidden", "true");
    document.body.classList.remove("project-detail-open");
    activeProject = null;
    isAnimating = false;
  }, 280);
}

function forceCloseProjectModal() {
  modalElements.overlay?.classList.remove("is-open", "is-closing");
  if (modalElements.overlay) {
    modalElements.overlay.style.display = "none";
    modalElements.overlay.setAttribute("aria-hidden", "true");
  }
  document.body.classList.remove("project-detail-open");
  activeProject = null;
  isAnimating = false;
}

function renderProject(project) {
  modalElements.type.textContent = project.type;
  modalElements.title.textContent = project.title;
  modalElements.summary.textContent = project.summary;
  modalElements.background.textContent = project.background || project.description;
  modalElements.status.textContent = `Status / ${project.status}`;
  renderProjectLink(modalElements.demo, {
    isAvailable: project.demoAvailable,
    url: project.demoUrl,
    availableText: "View Demo",
    unavailableText: "Coming Soon",
  });
  renderProjectLink(modalElements.github, {
    isAvailable: project.githubPublic,
    url: project.githubUrl,
    availableText: "GitHub",
    unavailableText: "Private Repo",
  });
  renderMedia(project);
  renderList(modalElements.features, project.features);
  renderList(modalElements.role, project.role);
  renderTech(project.tech);
}

function renderProjectLink(element, { isAvailable, url, availableText, unavailableText }) {
  const canOpen = Boolean(isAvailable && url);
  element.textContent = canOpen ? availableText : unavailableText;
  element.classList.toggle("is-disabled", !canOpen);
  element.setAttribute("aria-disabled", canOpen ? "false" : "true");

  if (canOpen) {
    element.href = url;
    element.target = "_blank";
    element.rel = "noopener noreferrer";
    element.tabIndex = 0;
    return;
  }

  element.removeAttribute("href");
  element.removeAttribute("target");
  element.removeAttribute("rel");
  element.tabIndex = -1;
}

function renderMedia(project) {
  modalElements.media.textContent = "";
  
  if (project.video) {
    const videoContainer = document.createElement("div");
    videoContainer.className = "project-modal-video-container";
    
    const video = document.createElement("video");
    video.src = project.video;
    video.muted = true;
    video.loop = true;
    video.autoplay = true;
    video.playsInline = true;
    video.preload = "auto";
    video.className = "project-modal-video";
    
    videoContainer.appendChild(video);
    modalElements.media.appendChild(videoContainer);
    return;
  }
  
  if (project.gallery && project.gallery.length > 1) {
    const galleryContainer = document.createElement("div");
    galleryContainer.className = "project-modal-gallery";
    
    project.gallery.forEach((imgSrc, index) => {
      const imgWrapper = document.createElement("div");
      imgWrapper.className = "project-gallery-item";
      imgWrapper.dataset.index = index;
      
      const img = document.createElement("img");
      img.src = imgSrc;
      img.alt = `${project.title} - ${index + 1}`;
      img.className = "project-gallery-image";
      
      imgWrapper.appendChild(img);
      galleryContainer.appendChild(imgWrapper);
    });
    
    modalElements.media.appendChild(galleryContainer);
    return;
  }

  const image = document.createElement("img");
  image.src = project.image;
  image.alt = `${project.title} preview`;
  image.className = "project-modal-image";
  modalElements.media.appendChild(image);
}

function renderList(container, items = []) {
  container.textContent = "";
  items.forEach((item) => {
    const li = document.createElement("li");
    li.textContent = item;
    container.appendChild(li);
  });
}

function renderTech(items = []) {
  modalElements.tech.textContent = "";
  items.forEach((item) => {
    const chip = document.createElement("span");
    chip.textContent = item;
    modalElements.tech.appendChild(chip);
  });
}

window.addEventListener("scene:change", () => {
  if (activeProject) forceCloseProjectModal();
});

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initProjectCards);
} else {
  initProjectCards();
}
