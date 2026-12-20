const queue = [];
let listener;

export function subscribe(callback) {
  listener = callback;
  if (queue.length) callback(queue[0]);
  return () => { listener = undefined; };
}

export function confirmAction(message, mode = 'confirm') {
  return new Promise((resolve) => {
    const request = {
      message, mode,
      finish(value) {
        if (queue[0] !== request) return;
        queue.shift();
        resolve(value);
        listener?.(queue[0] || null);
      }
    };
    queue.push(request);
    if (queue.length === 1) listener?.(request);
  });
}
