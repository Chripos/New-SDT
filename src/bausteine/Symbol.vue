<script setup lang="ts">
// Reiter-Symbole aus den Branchenpaketen (Lucide-Namen) als Vue-Bausteine.
import { computed } from "vue";
import {
	Bike, BookOpen, Bug, Building, Calendar, CalendarCheck, CalendarDays, Camera, ClipboardList, Clock,
	Construction, Droplets, Factory, FileCheck, FileText, Flame, Folder, FolderKanban, HardHat, House, Inbox,
	Landmark, Layout, Leaf, ListChecks, Monitor, Music, PenTool, Receipt, Route, Ruler, Settings, ShieldCheck,
	Siren, Snowflake, Speaker, Star, Sun, Thermometer, TreeDeciduous, Truck, User, Users, Waves, Wrench, Zap,
} from "lucide-vue-next";

const SYMBOLE: Record<string, unknown> = {
	home: House, users: Users, inbox: Inbox, "file-text": FileText, tool: Wrench, receipt: Receipt, user: User,
	landmark: Landmark, "list-checks": ListChecks, settings: Settings, bike: Bike, "book-open": BookOpen, bug: Bug,
	building: Building, calendar: Calendar, "calendar-check": CalendarCheck, "calendar-days": CalendarDays,
	camera: Camera, "clipboard-list": ClipboardList, clock: Clock, construction: Construction, droplets: Droplets,
	factory: Factory, "file-check": FileCheck, flame: Flame, folder: Folder, "folder-kanban": FolderKanban,
	"hard-hat": HardHat, layout: Layout, leaf: Leaf, monitor: Monitor, music: Music, "pen-tool": PenTool,
	route: Route, ruler: Ruler, "shield-check": ShieldCheck, siren: Siren, snowflake: Snowflake, speaker: Speaker,
	sun: Sun, thermometer: Thermometer, "tree-deciduous": TreeDeciduous, truck: Truck, waves: Waves,
	wrench: Wrench, zap: Zap,
};

const props = defineProps<{ name: string; groesse?: number }>();
const komponente = computed(() => SYMBOLE[props.name] || Star);
</script>

<template>
	<component :is="komponente" :size="groesse || 20" :stroke-width="1.8" aria-hidden="true" />
</template>
