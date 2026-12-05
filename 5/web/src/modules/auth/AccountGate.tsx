import type { ReactNode } from "react";
import { Skeleton } from "@shared/ui/Feedback";
import { useAccount, type User } from "./useAccount";
export function AccountGate({ children }: { children: (user: User) => ReactNode }) {
  const { session, register, oauthError, auth, submit, toggleMode } = useAccount();
  if (session.isPending) return <Skeleton />;
  if (session.isError)
    return (
      <aside role='alert'>
        Не удалось проверить вход. <button onClick={() => void session.refetch()}>Повторить</button>
      </aside>
    );
  if (session.data)
    return (
      <>
        <div className='account-bar'>
          <span>{session.data.email}</span>
          <button disabled={auth.isPending} onClick={() => auth.mutate({ action: "logout" })}>
            Выйти
          </button>
        </div>
        {auth.error && <aside role='alert'>{auth.error.message}</aside>}
        {children(session.data)}
      </>
    );
  return (
    <section className='auth-panel'>
      <h1>{register ? "Регистрация" : "Вход в портфель"}</h1>
      {oauthError && <p role='alert'>{oauthError}</p>}
      <form onSubmit={submit}>
        <label>
          Электронная почта
          <input name='email' type='email' autoComplete='email' required />
        </label>
        <label>
          Пароль
          <input
            name='password'
            type='password'
            autoComplete={register ? "new-password" : "current-password"}
            minLength={8}
            required
          />
        </label>
        {register && <small>Минимум 8 символов</small>}
        {auth.error && <p role='alert'>{auth.error.message}</p>}
        <button className='primary' disabled={auth.isPending}>
          {register ? "Зарегистрироваться" : "Войти"}
        </button>
      </form>
      <a className='yandex-login' href='/api/auth/yandex'>
        Войти с Яндекс ID
      </a>
      <button className='quiet' disabled={auth.isPending} onClick={toggleMode}>
        {register ? "Уже есть аккаунт? Войти" : "Создать аккаунт"}
      </button>
    </section>
  );
}
