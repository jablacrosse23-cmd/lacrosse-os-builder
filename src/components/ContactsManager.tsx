"use client";

import { useState, type FormEvent } from "react";
import { useMutation, useQuery } from "convex/react";
import { ConvexError } from "convex/values";
import { api } from "../../convex/_generated/api";
import type { Doc, Id } from "../../convex/_generated/dataModel";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Field,
  Input,
  Select,
  Table,
  TBody,
  TD,
  TH,
  THead,
  TR,
} from "@/components/ui";

type Role = "player" | "parent" | "staff";
const ROLES: Role[] = ["player", "parent", "staff"];
const ROLE_LABELS: Record<Role, string> = {
  player: "Player",
  parent: "Parent",
  staff: "Staff",
};

function messageFromError(err: unknown): string {
  if (err instanceof ConvexError && typeof err.data === "string") {
    return err.data;
  }
  return "Something went wrong. Try again.";
}

export function ContactsManager({ teamId }: { teamId: string }) {
  const id = teamId as Id<"teams">;
  const contacts = useQuery(api.contacts.listByTeam, { teamId: id });
  const addContact = useMutation(api.contacts.add);
  const updateContact = useMutation(api.contacts.update);
  const removeContact = useMutation(api.contacts.remove);

  const [editing, setEditing] = useState<Doc<"contacts"> | null>(null);
  const [name, setName] = useState("");
  const [role, setRole] = useState<Role>("player");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [emailEnabled, setEmailEnabled] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function resetForm() {
    setEditing(null);
    setName("");
    setRole("player");
    setEmail("");
    setPhone("");
    setEmailEnabled(true);
    setError(null);
  }

  function startEdit(contact: Doc<"contacts">) {
    setEditing(contact);
    setName(contact.name);
    setRole(contact.role);
    setEmail(contact.email ?? "");
    setPhone(contact.phone ?? "");
    setEmailEnabled(contact.emailEnabled);
    setError(null);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const emailValue = email.trim() ? email : null;
    const phoneValue = phone.trim() ? phone : null;
    try {
      if (editing) {
        await updateContact({
          contactId: editing._id,
          name,
          role,
          email: emailValue,
          phone: phoneValue,
          emailEnabled,
          smsEnabled: editing.smsEnabled,
        });
      } else {
        await addContact({ teamId: id, name, role, email: emailValue, phone: phoneValue });
      }
      resetForm();
    } catch (err) {
      setError(messageFromError(err));
    } finally {
      setBusy(false);
    }
  }

  async function handleRemove(contactId: Id<"contacts">) {
    await removeContact({ contactId });
    if (editing?._id === contactId) {
      resetForm();
    }
  }

  return (
    <div className="space-y-6">
      <Card className="p-6">
        <h2 className="text-ink text-sm font-semibold">
          {editing ? "Edit contact" : "Add contact"}
        </h2>
        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Name" htmlFor="contact-name">
              <Input
                id="contact-name"
                required
                placeholder="Jordan Rivera"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </Field>
            <Field label="Role" htmlFor="contact-role">
              <Select
                id="contact-role"
                value={role}
                onChange={(e) => setRole(e.target.value as Role)}
              >
                {ROLES.map((r) => (
                  <option key={r} value={r}>
                    {ROLE_LABELS[r]}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Email" htmlFor="contact-email">
              <Input
                id="contact-email"
                type="email"
                placeholder="jordan@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </Field>
            <Field label="Phone (optional)" htmlFor="contact-phone">
              <Input
                id="contact-phone"
                placeholder="555-0100"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
            </Field>
          </div>

          {editing ? (
            <label className="text-ink flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={emailEnabled}
                onChange={(e) => setEmailEnabled(e.target.checked)}
                className="border-border text-accent focus:ring-accent/30 h-4 w-4 rounded"
              />
              Send email alerts to this contact
            </label>
          ) : null}

          <div className="flex items-center gap-3 pt-1">
            <Button type="submit" disabled={busy}>
              {busy ? "Saving..." : editing ? "Save changes" : "Add contact"}
            </Button>
            {editing ? (
              <Button type="button" variant="ghost" onClick={resetForm}>
                Cancel
              </Button>
            ) : null}
          </div>

          {error ? <p className="text-sm text-red-600">{error}</p> : null}
        </form>
      </Card>

      {contacts === undefined ? (
        <div className="border-border bg-surface text-muted rounded-[10px] border px-4 py-12 text-center text-sm">
          Loading contacts...
        </div>
      ) : contacts.length === 0 ? (
        <div className="border-border bg-surface rounded-[10px] border">
          <EmptyState
            title="No contacts yet"
            description="Add the first recipient above to start building the roster."
          />
        </div>
      ) : (
        <Table>
          <THead>
            <TR>
              <TH>Name</TH>
              <TH>Role</TH>
              <TH>Email</TH>
              <TH>Alerts</TH>
              <TH className="text-right">Actions</TH>
            </TR>
          </THead>
          <TBody>
            {contacts.map((contact) => (
              <TR key={contact._id}>
                <TD className="font-medium">{contact.name}</TD>
                <TD className="text-muted">{ROLE_LABELS[contact.role as Role]}</TD>
                <TD className="text-muted">{contact.email ?? "No email"}</TD>
                <TD>
                  {contact.emailEnabled ? (
                    <Badge tone="accent">Email on</Badge>
                  ) : (
                    <Badge tone="neutral">Email off</Badge>
                  )}
                </TD>
                <TD>
                  <div className="flex items-center justify-end gap-1">
                    <Button size="sm" variant="ghost" onClick={() => startEdit(contact)}>
                      Edit
                    </Button>
                    <Button
                      size="sm"
                      variant="danger"
                      onClick={() => void handleRemove(contact._id)}
                    >
                      Remove
                    </Button>
                  </div>
                </TD>
              </TR>
            ))}
          </TBody>
        </Table>
      )}
    </div>
  );
}
