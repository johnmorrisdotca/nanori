import { renderToString } from "react-dom/server";
import { PeopleList } from "./PeopleList";

console.log(renderToString(<PeopleList seed="demo" />));
