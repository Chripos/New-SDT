declare module "*.vue" {
	import type { DefineComponent } from "vue";
	const komponente: DefineComponent<object, object, any>;
	export default komponente;
}
