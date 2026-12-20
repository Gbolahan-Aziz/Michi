import { useState } from "react";
import { Lock } from "lucide-react";
import { motion } from "framer-motion";
import { useSettings } from "../lib/settings";

/**
 * Prototype of the alert arriving on a locked phone (native build: a
 * LocalNotification with a full-screen intent). Tap to open the app.
 */
export function LockAlert({ title, body }: { title: string; body: string }) {
  const { locked } = useSettings();
  const [open, setOpen] = useState(false);
  if (!locked || open) return null;
  const now = new Date();
  const time = `${now.getHours()}:${String(now.getMinutes()).padStart(2, "0")}`;
  const date = now.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });
  return (
    <button className="lock" onClick={() => setOpen(true)} aria-label={`Lock screen alert: ${title}. ${body}. Tap to open.`}>
      <Lock size={18} aria-hidden="true" />
      <div className="clock">{time}</div>
      <div className="date">{date}</div>
      <motion.div
        className="notif"
        initial={{ y: -30, opacity: 0, scale: 0.96 }}
        animate={{ y: 0, opacity: 1, scale: 1 }}
        transition={{ delay: 0.25, type: "spring", stiffness: 320, damping: 22 }}
      >
        <span className="appicon" lang="ja">
          道
        </span>
        <div>
          <div className="meta">
            <b>Michi</b> <span>now</span>
          </div>
          <div className="t">{title}</div>
          <div className="b">{body}</div>
        </div>
      </motion.div>
      <div className="grow" />
      <div className="open">Tap to open</div>
    </button>
  );
}
