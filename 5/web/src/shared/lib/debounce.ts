export const debounce = <T>(callback: (value: T) => void, delay = 300) => {
  let timer: ReturnType<typeof setTimeout>;
  const schedule = (value: T) => {
    clearTimeout(timer);
    timer = setTimeout(() => callback(value), delay);
  };
  schedule.cancel = () => clearTimeout(timer);
  return schedule;
};
