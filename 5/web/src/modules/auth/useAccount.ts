import { useEffect, useState, type FormEvent } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { accountRequest, notifyTabs } from "@shared/api/accountClient";
const userSchema = z.object({ id: z.number(), email: z.email() });
export type User = z.infer<typeof userSchema>;
const sessionKey = ["session"];
const signal = "kurs.session.changed";
const oauthErrors: Record<string, string> = {
  setup: "Для входа через Яндекс требуется настройка OAuth-клиента.",
  expired: "Попытка входа истекла. Начните вход ещё раз.",
  cancelled: "Вход через Яндекс отменён.",
  email: "Этот email уже зарегистрирован. Войдите с паролем.",
  failed: "Не удалось завершить вход через Яндекс. Попробуйте ещё раз."
};
export function useAccount() {
  const client = useQueryClient();
  const session = useQuery({
    queryKey: sessionKey,
    queryFn: async () => userSchema.nullable().parse(await accountRequest("auth/session")),
    staleTime: 0,
    refetchOnWindowFocus: true
  });
  const [register, setRegister] = useState(false);
  const oauthError =
    oauthErrors[new URLSearchParams(location.hash.split("?")[1]).get("oauth") ?? ""];
  const auth = useMutation({
    mutationFn: async ({
      action,
      fields
    }: {
      action: "login" | "register" | "logout";
      fields?: { email: string; password: string };
    }) => userSchema.nullable().parse(await accountRequest("auth/" + action, "POST", fields)),
    onSuccess: (user) => {
      setRegister(false);
      if (!user && session.data) {
        try {
          localStorage.removeItem("kurs.portfolio." + session.data.id);
        } catch {
          /* Optional cache. */
        }
      }
      client.removeQueries({ queryKey: ["purchases"] });
      client.setQueryData(sessionKey, user);
      notifyTabs(signal);
    }
  });
  useEffect(() => {
    const sync = (e: StorageEvent) => {
      if (e.key === signal) {
        client.removeQueries({ queryKey: ["purchases"] });
        void client.invalidateQueries({ queryKey: sessionKey });
      }
    };
    window.addEventListener("storage", sync);
    const expired = () => client.setQueryData(sessionKey, null);
    window.addEventListener("kurs-session-expired", expired);
    return () => {
      window.removeEventListener("storage", sync);
      window.removeEventListener("kurs-session-expired", expired);
    };
  }, [client]);
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    auth.mutate({
      action: register ? "register" : "login",
      fields: { email: String(data.get("email")), password: String(data.get("password")) }
    });
  }
  const toggleMode = () => {
    auth.reset();
    setRegister(!register);
  };
  return { session, register, oauthError, auth, submit, toggleMode };
}
