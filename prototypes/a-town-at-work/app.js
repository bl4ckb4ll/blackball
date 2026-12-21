(() => {
  const records = { ...window.ordinaryWorkDelivery, ...window.ordinaryWorkExploration };
  const points = window.ordinaryWorkPoints;
  const labels = {
    documented: 'Documented',
    illustrative: 'Example',
    open: 'Open question'
  };

  const scene = document.querySelector('.scene');
  const reader = document.querySelector('#explore');
  const record = document.querySelector('#record');
  const template = document.querySelector('#record-template');
  const back = document.querySelector('#back');
  const hotspotGroup = document.querySelector('#hotspots');
  const choiceGroup = document.querySelector('#scene-choices');
  const buttonsById = new Map();
  let path = [points[0].id];
  let sceneTrigger = null;

  function element(tag, content, className) {
    const item = document.createElement(tag);
    item.textContent = content;
    if (className) item.className = className;
    return item;
  }

  function button(content, className) {
    const item = element('button', content, className);
    item.type = 'button';
    return item;
  }

  function openEntry(id, trigger) {
    path = [id];
    sceneTrigger = trigger;
    render(true);
  }

  for (const point of points) {
    const pin = button('', 'hotspot');
    pin.setAttribute('aria-label', point.label);
    pin.setAttribute('title', point.label);
    pin.style.setProperty('--x', point.x / 10 + '%');
    pin.style.setProperty('--y', point.y / 6 + '%');
    const pinMark = element('span', '+', 'pin');
    pinMark.setAttribute('aria-hidden', 'true');
    pin.append(pinMark);
    hotspotGroup.append(pin);

    const choice = button(point.label, 'scene-choice');
    choiceGroup.append(choice);
    buttonsById.set(point.id, [pin, choice]);
    for (const control of [pin, choice]) {
      control.setAttribute('aria-controls', 'explore');
      control.addEventListener('click', () => openEntry(point.id, control));
    }
  }

  function render(moveFocus) {
    const node = records[path.at(-1)];
    const contents = template.content.cloneNode(true);
    contents.querySelector('.record-kind').textContent = node.kind;
    contents.querySelector('.status').classList.add(node.status);
    contents.querySelector('.status-label').textContent = labels[node.status];
    const title = contents.querySelector('h2');
    title.textContent = node.title;
    contents.querySelector('.record-body').textContent = node.body;

    const sources = contents.querySelector('.sources');
    for (const source of node.sources ?? []) {
      const row = document.createElement('li');
      const link = element('a', source.label);
      link.href = source.url;
      row.append(link);
      sources.querySelector('ul').append(row);
    }
    sources.hidden = !node.sources?.length;

    const follow = contents.querySelector('.follow');
    for (const link of node.links ?? []) {
      const row = document.createElement('li');
      const question = button(link.question, 'question');
      const status = records[link.to].status;
      question.append(element('span', labels[status], 'question-status ' + status));
      question.addEventListener('click', () => {
        path.push(link.to);
        render(true);
      });
      row.append(question);
      follow.querySelector('ul').append(row);
    }
    follow.hidden = !node.links?.length;

    record.replaceChildren(contents);
    back.hidden = path.length === 1;
    for (const [id, controls] of buttonsById) {
      for (const control of controls) {
        control.setAttribute('aria-pressed', String(id === path[0]));
      }
    }
    if (moveFocus) {
      title.focus({ preventScroll: true });
      const top = title.getBoundingClientRect().top;
      if (top < 16 || top > window.innerHeight * 0.7) {
        reader.scrollIntoView({ block: 'start' });
      }
    }
  }

  back.addEventListener('click', () => {
    path.pop();
    render(true);
  });

  document.querySelector('#return-scene').addEventListener('click', () => {
    const target = sceneTrigger ?? buttonsById.get(path[0])[0];
    target.focus({ preventScroll: true });
    scene.scrollIntoView({ block: 'nearest' });
  });

  render(false);
})();
