interface QueryStatus {
  isFetching: boolean;
  error: Error | null;
  data?: { warning?: string; updated: string };
  refetch: (options: { cancelRefetch: boolean }) => Promise<unknown>;
}
export function Status({ queries }: { queries: QueryStatus[] }) {
  const messages = queries.flatMap((query) => {
    const message =
      query.data?.warning ||
      (query.error &&
        (query.error instanceof TypeError
          ? "Нет соединения с сервером."
          : "Не удалось обновить данные. " + query.error.message));
    if (!message) return [];
    return [
      message +
        (query.data
          ? " Снимок от " + new Date(query.data.updated).toLocaleString("ru-RU") + "."
          : "")
    ];
  });
  const updated = queries[0]?.data?.updated;
  return (
    <>
      <div className='status' role='status'>
        {queries.some((q) => q.isFetching) ? (
          <>
            <i className='spinner' />
            Обновление…
          </>
        ) : updated ? (
          "Обновлено " + new Date(updated).toLocaleTimeString("ru-RU")
        ) : (
          "Ожидание данных"
        )}
        <button
          className='quiet'
          onClick={() => queries.forEach((q) => void q.refetch({ cancelRefetch: false }))}
        >
          Обновить
        </button>
      </div>
      {messages.length > 0 && <aside role='alert'>{[...new Set(messages)].join(" ")}</aside>}
    </>
  );
}
export function Skeleton() {
  return (
    <div className='skeleton' aria-label='Загрузка данных' role='status'>
      {[1, 2, 3, 4].map((i) => (
        <i key={i} />
      ))}
    </div>
  );
}
