import "@angular/compiler";
import { provideZonelessChangeDetection } from "@angular/core";
import { bootstrapApplication } from "@angular/platform-browser";
import { PeopleListComponent } from "./people-list.component";

void bootstrapApplication(PeopleListComponent, { providers: [provideZonelessChangeDetection()] });
