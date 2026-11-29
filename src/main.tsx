import { createRoot } from "react-dom/client";
import { ThemeProvider } from "next-themes";
import App from "./App.tsx";
import "./index.css";

// Theme: class on <html> ("dark" | "light"); default follows the OS.
// index.html applies the saved class before first paint to avoid a flash.
createRoot(document.getElementById("root")!).render(
	<ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
		<App />
	</ThemeProvider>,
);

if ("serviceWorker" in navigator) {
	window.addEventListener("load", () => {
		navigator.serviceWorker
			.register("/sw.js")
			.catch((error) => console.error("Service worker registration failed", error));
	});
}
