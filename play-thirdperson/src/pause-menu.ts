export type PauseActions = {
  onResume: () => void;
  onEditAppearance: () => void;
  onLogout?: () => void;
};

export class PauseMenu {
  open = false;

  constructor(
    private el: HTMLElement,
    private actions: PauseActions
  ) {
    this.render();
  }

  private render() {
    this.el.innerHTML = `
      <div class="panel">
        <h1>Paused</h1>
        <p>Mouse unlocked. Resume to continue looking around.</p>
        <div class="menu-actions">
          <button type="button" class="primary" id="pause-resume">Resume</button>
          <button type="button" id="pause-edit">Edit appearance</button>
          <button type="button" id="pause-logout">Log out</button>
          <a class="primary" id="pause-poses" href="/recover-poses.html" style="display:inline-block;text-align:center;text-decoration:none">Recover weapon poses</a>
        </div>
        <p class="hint">V camera · Alt aim actions · Esc pauses · bookmark rock-tempest.pages.dev</p>
        <p class="hint"><a href="/download.html" style="color:#c9a227">Download desktop client</a></p>
      </div>
    `;
    this.el.querySelector("#pause-resume")!.addEventListener("click", () => {
      this.close();
      this.actions.onResume();
    });
    this.el.querySelector("#pause-edit")!.addEventListener("click", () => {
      this.close();
      this.actions.onEditAppearance();
    });
    this.el.querySelector("#pause-logout")?.addEventListener("click", () => {
      this.close();
      this.actions.onLogout?.();
    });
  }

  show() {
    this.open = true;
    this.el.hidden = false;
  }

  close() {
    this.open = false;
    this.el.hidden = true;
  }

  toggle() {
    if (this.open) this.close();
    else this.show();
  }
}
