import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";
import { ContextForm } from "@/src/components/context-form";

describe("ContextForm", () => {
  afterEach(cleanup);
  it("uses labelled option groups and needs no text input on the common path", () => {
    render(<ContextForm />);

    expect(screen.getByRole("group", { name: "Wie alt ist das Kind?" })).toBeInTheDocument();
    expect(screen.getByRole("group", { name: "Wie viel Zeit habt ihr?" })).toBeInTheDocument();
    expect(screen.getByRole("group", { name: "Wo soll es stattfinden?" })).toBeInTheDocument();
    expect(screen.getByRole("group", { name: "Was darf der Moment kosten?" })).toBeInTheDocument();
    expect(screen.getByRole("group", { name: "Wie viel Energie hat das Kind gerade?" })).toBeInTheDocument();
    expect(screen.getByRole("group", { name: "Wie viel Energie hast du gerade?" })).toBeInTheDocument();
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
  });

  it("summarizes missing required choices and focuses the summary", async () => {
    const user = userEvent.setup();
    render(<ContextForm />);

    await user.click(screen.getByRole("button", { name: "Bis zu 3 Ideen zeigen" }));

    const alert = screen.getByRole("alert");
    await waitFor(() => expect(alert).toHaveFocus());
    expect(alert).toHaveTextContent("Bitte wähle Altersband aus.");
    expect(alert).toHaveTextContent("Bitte wähle deine Energie aus.");
  });

  it("restores prior URL choices when the adult changes their answers", () => {
    render(
      <ContextForm
        initialQuery="ageBand=4_6&availableMinutes=90&setting=outdoor&maxBudgetEur=0&childEnergy=low&caregiverEnergy=medium&themes=nature&constraints=no_car"
      />,
    );

    expect(screen.getByLabelText("4–6 Jahre")).toBeChecked();
    expect(screen.getByLabelText("90 Minuten")).toBeChecked();
    expect(screen.getByLabelText("Draußen")).toBeChecked();
    expect(screen.getByLabelText("Kostenlos")).toBeChecked();
    expect(screen.getByLabelText("Ruhig")).toBeChecked();
    expect(screen.getByLabelText("Mittel")).toBeChecked();
    expect(screen.getByLabelText("Natur")).toBeChecked();
    expect(screen.getByLabelText("Ohne Auto")).toBeChecked();
  });
});
