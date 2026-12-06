import { mount } from "svelte";
import PeopleList from "./PeopleList.svelte";

mount(PeopleList, { target: document.getElementById("app")!, props: { seed: "demo" } });
