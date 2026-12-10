function renderStartScreen(root: HTMLElement): void {
  const screen = document.createElement('main');
  screen.className = 'start-screen';

  const title = document.createElement('h1');
  title.textContent = 'Fernrow';

  const tagline = document.createElement('p');
  tagline.textContent = 'Een rustige blokpuzzel met een eigen tuin.';

  screen.append(title, tagline);
  root.replaceChildren(screen);
}

const root = document.getElementById('app');
if (root) {
  renderStartScreen(root);
}
