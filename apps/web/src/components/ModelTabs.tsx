import { NavLink } from "react-router-dom";
import { PROVIDERS } from "../models";

export default function ModelTabs() {
  return (
    <nav className="model-tabs" aria-label="选择模型提供方">
      {PROVIDERS.map((item) => (
        <NavLink
          key={item.provider}
          to={item.route}
          className={({ isActive }) => `model-tab ${isActive ? "active" : ""}`}
        >
          <span>{item.label}</span>
          <small>{item.defaultModel}</small>
        </NavLink>
      ))}
    </nav>
  );
}
