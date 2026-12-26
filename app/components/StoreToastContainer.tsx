"use client";

import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

export default function StoreToastContainer() {
  return (
    <ToastContainer
      containerId="store"
      position="bottom-center"
      autoClose={2200}
      hideProgressBar
      newestOnTop
      closeButton={false}
      pauseOnHover
      draggable={false}
      theme="dark"
      limit={3}
      style={{ zIndex: 10000, pointerEvents: "none" }}
    />
  );
}
