import "./style.css";
import { mount } from "./sidebar.js";

export function activate({ onCleanup }) {
  onCleanup(mount());
}
