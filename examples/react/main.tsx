import { createRoot } from "react-dom/client";
import { PeopleList } from "./PeopleList";

createRoot(document.getElementById("root")!).render(<PeopleList seed="demo" />);
