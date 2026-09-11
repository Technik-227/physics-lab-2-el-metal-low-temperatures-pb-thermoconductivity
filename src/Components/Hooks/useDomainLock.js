import { useEffect } from "react";

const ALLOWED_HOSTS = [
  "physics-lab-2-el-metal-low-temperat-two.vercel.app", 
  "localhost", // Uncomment this line when developing locally
  // "127.0.0.1", // Uncomment this line when developing locally
];

export function useDomainLock() {
  useEffect(() => {
    const hostname = window.location.hostname;
    
    if (window.location.protocol === "file:" || !ALLOWED_HOSTS.includes(hostname)) {
      document.body.innerHTML = `
        <div style="
          height: 100vh;
          display: flex;
          flex-direction: column;
          justify-content: center;
          align-align: center;
          background: #0f172a;
          color: #ef4444;
          font-family: monospace;
          text-align: center;
        ">
          <h1>Unauthorized Local Copy</h1>
          <p style="color: #94a3b8;">This application can only be accessed online via its official domain.</p>
        </div>
      `;
      throw new Error("Local execution blocked.");
    }
  }, []);
}