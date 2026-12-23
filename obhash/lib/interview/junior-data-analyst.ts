import "server-only";
import type { NewQuestion } from "@/lib/interview/questions";

// The one set written by hand. Other roles' questions are written by AI on first use (questions.ts).
export const JUNIOR_DATA_ANALYST: NewQuestion[] = [
  { kind: "experience", prompt: "Tell me about a time you used data to answer a question.", checklist: [
    "Says what the question was", "Says what data they used", "Says what they did with the data", "Says what the answer or result was"] },
  { kind: "experience", prompt: "Tell me about a time you found a mistake in a report or a table.", checklist: [
    "Says what the mistake was", "Says how they noticed it", "Says how they fixed it or who they told", "Says what they did to stop it from happening again"] },
  { kind: "experience", prompt: "Tell me about a time you had to finish a task with little time.", checklist: [
    "Says what the task was", "Says what they did first and why", "Says how they checked the work or kept it correct", "Says how it ended"] },
  { kind: "situation", prompt: "You find duplicate rows in a report. What do you do?", checklist: [
    "Checks if the rows are real duplicates or only look alike", "Looks for the cause, such as a join or a double import", "Removes or fixes them without losing the original data", "Tells the people who use the report, or checks the totals again"] },
  { kind: "situation", prompt: "Sales dropped last week. How do you find out why?", checklist: [
    "Checks first that the data is complete and correct", "Compares with an earlier period", "Splits the numbers, such as by product, place or customer", "Says how they would share or test the likely reason"] },
  { kind: "situation", prompt: "Two reports show different totals for the same month. What do you do?", checklist: [
    "Compares how each total is defined or calculated", "Checks the dates, filters or data source of each report", "Finds the rows or group where the numbers differ", "Tells people which number to use and why"] },
  { kind: "situation", prompt: "A manager asks for \"all the data\" by tomorrow. What do you do?", checklist: [
    "Asks what decision or question the data is for", "Agrees on which data matters most", "Says what is possible by tomorrow", "Mentions checking the data, or keeping private data safe, before sending it"] },
  { kind: "skill", prompt: "How would you explain a join to a manager who does not work with data?", checklist: [
    "Says that a join puts two tables together", "Says that the tables are matched on something they share", "Gives a simple example, such as customers and orders", "Says what happens to rows with no match, or why a join is useful"] },
  { kind: "skill", prompt: "Which chart would you use to show a trend, and why?", checklist: [
    "Names a line chart, or another chart that fits change over time", "Says why it fits, such as showing change over time", "Says what goes on the axes, or gives an example", "Says what could mislead, such as a cut axis or too many lines"] },
  { kind: "skill", prompt: "Explain the difference between an average and a median to someone new to data.", checklist: [
    "Says that an average is the total divided by the count", "Says that a median is the middle value", "Says that very high or low values change the average more", "Gives an example, or says when to use the median"] },
];
