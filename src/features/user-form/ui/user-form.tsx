import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";

import { roleLabel } from "@entities/session";
import { ApiError } from "@shared/api";
import { Button, FieldError, Input, Label, Notice, PasswordHints, Select } from "@shared/ui";

import { userSchema, type UserValues } from "../model/schema";

export function UserForm({ onSubmit }: { onSubmit: (values: UserValues) => Promise<void> }) {
  const [formError, setFormError] = useState("");
  const form = useForm<UserValues>({
    resolver: zodResolver(userSchema),
    defaultValues: { email: "", password: "", role: "editor" },
    mode: "onChange",
  });
  const password = form.watch("password");
  const role = useWatch({ control: form.control, name: "role" });

  async function submit(values: UserValues) {
    setFormError("");
    try {
      await onSubmit(values);
      form.reset({ email: "", password: "", role: "editor" });
    } catch (error) {
      if (error instanceof ApiError) {
        setFormError(error.message);
        for (const [field, message] of Object.entries(error.fields)) {
          if (field === "email" || field === "password" || field === "role") form.setError(field, { message });
        }
        return;
      }
      setFormError("Не удалось создать пользователя");
    }
  }

  return (
    <form className="flex flex-col gap-4" onSubmit={form.handleSubmit(submit)}>
      {formError ? <Notice>{formError}</Notice> : null}
      <div>
        <Label htmlFor="user-email">Почта</Label>
        <Input id="user-email" type="email" autoComplete="off" {...form.register("email")} />
        <FieldError>{form.formState.errors.email?.message}</FieldError>
      </div>
      <div>
        <Label htmlFor="user-password">Пароль</Label>
        <Input id="user-password" type="password" autoComplete="new-password" {...form.register("password")} />
        <PasswordHints password={password} />
        <FieldError>{form.formState.errors.password?.message}</FieldError>
      </div>
      <div>
        <Label htmlFor="user-role">Роль</Label>
        <Select id="user-role" value={role} onChange={(value) => form.setValue("role", value as UserValues["role"], { shouldDirty: true })}>
          <option value="admin">{roleLabel.admin}</option>
          <option value="editor">{roleLabel.editor}</option>
          <option value="host">{roleLabel.host}</option>
        </Select>
      </div>
      <div>
        <Button disabled={form.formState.isSubmitting} type="submit">
          {form.formState.isSubmitting ? "Создаём…" : "Создать"}
        </Button>
      </div>
    </form>
  );
}
