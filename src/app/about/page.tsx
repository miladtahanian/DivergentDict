"use client";

import { useEffect } from "react";
import { withBasePath } from "@/lib/base-path";

export default function AboutPage() {
  useEffect(() => {
    window.location.replace(withBasePath("/#about"));
  }, []);

  return null;
}
