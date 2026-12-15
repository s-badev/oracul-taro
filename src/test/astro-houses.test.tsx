import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { BirthForm } from "@/components/astro/BirthForm";

afterEach(cleanup);

it("explains the houses only on request, and keeps no trace of it", () => {
  const stored = vi.spyOn(Storage.prototype, "setItem");
  const onApply = vi.fn();
  const { container } = render(<BirthForm applied={null} onApply={onApply} />);
  const button = screen.getByRole("button", { name: "Какво е това?" });
  const text = /Домовете са 12-те области/;
  expect(button).toHaveAttribute("type", "button");
  expect(button).toHaveAttribute("aria-controls", "astro-houses-help");
  expect(button).toHaveAttribute("aria-expanded", "false");
  expect(screen.queryByText(/12-те области/)).toBeNull();

  fireEvent.click(button);
  expect(button).toHaveAttribute("aria-expanded", "true");
  const help = document.getElementById("astro-houses-help")!;
  expect(help).toHaveTextContent(text);
  expect(help).toHaveTextContent(
    "Знаците на планетите и аспектите не се променят. Променя се само в коя къща попада всяка планета.",
  );
  expect([...help.querySelectorAll("b")].map((bold) => bold.textContent)).toEqual([
    "Домовете",
    "Placidus:",
    "Цели знаци:",
  ]);
  // Under the form and above the box for an unknown hour.
  expect(container.querySelector("form + #astro-houses-help + label.astro-option")).not.toBeNull();

  fireEvent.click(button);
  expect(button).toHaveAttribute("aria-expanded", "false");
  expect(document.getElementById("astro-houses-help")).toBeNull();

  expect(onApply).not.toHaveBeenCalled();
  expect(screen.queryByRole("alert")).toBeNull();
  expect((screen.getByLabelText("Домове") as HTMLSelectElement).value).toBe("placidus");
  expect(stored).not.toHaveBeenCalled();
  expect(localStorage.length + sessionStorage.length).toBe(0);
  expect(location.search + location.hash).toBe("");
});
