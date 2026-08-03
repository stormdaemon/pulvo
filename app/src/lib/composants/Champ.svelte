<script lang="ts">
	// Champ de formulaire (doc 06 § 3.2) : label toujours visible, validation au
	// blur, message d'erreur relié par aria-describedby, jamais de vidage.
	import { CircleAlert } from '@lucide/svelte';

	let {
		id = `champ-${Math.random().toString(36).slice(2, 8)}`,
		label,
		facultatif = false,
		type = 'text',
		inputmode,
		autocomplete,
		placeholder,
		aide,
		erreur = $bindable(null),
		valeur = $bindable(''),
		unite,
		onblur,
		oninput
	}: {
		id?: string;
		label: string;
		facultatif?: boolean;
		type?: string;
		inputmode?: 'decimal' | 'numeric' | 'email' | 'text' | 'search';
		autocomplete?: string;
		placeholder?: string;
		aide?: string;
		erreur?: string | null;
		valeur?: string;
		unite?: string;
		onblur?: () => void;
		/** Appelé après chaque frappe (après la re-validation interne). */
		oninput?: () => void;
	} = $props();
</script>

<div class="champ">
	<label for={id}>{label}{#if facultatif}<span class="facultatif"> — facultatif</span>{/if}</label>
	<div class="zone" class:en-erreur={erreur}>
		<input
			{id}
			{type}
			{inputmode}
			{placeholder}
			autocomplete={autocomplete as never}
			bind:value={valeur}
			aria-invalid={erreur ? 'true' : undefined}
			aria-describedby={erreur ? `${id}-erreur` : aide ? `${id}-aide` : undefined}
			oninput={() => {
				// re-validation à la frappe une fois l'erreur affichée
				if (erreur) erreur = null;
				oninput?.();
			}}
			{onblur}
		/>
		{#if unite}<span class="unite" aria-hidden="true">{unite}</span>{/if}
		{#if erreur}<span class="icone-erreur" aria-hidden="true"><CircleAlert size={20} /></span>{/if}
	</div>
	{#if erreur}
		<p class="erreur" id="{id}-erreur" aria-live="polite">
			<CircleAlert size={16} aria-hidden="true" />
			{erreur}
		</p>
	{:else if aide}
		<p class="aide" id="{id}-aide">{aide}</p>
	{/if}
</div>

<style>
	.champ {
		display: flex;
		flex-direction: column;
	}
	label {
		font-size: 15px;
		font-weight: 500;
		line-height: 22px;
		margin-bottom: 6px;
		color: var(--encre);
	}
	.facultatif {
		color: var(--encre-secondaire);
		font-weight: 400;
	}
	.zone {
		position: relative;
		display: flex;
		align-items: center;
	}
	input {
		width: 100%;
		height: 56px;
		background: var(--fond-surface);
		border: 1.5px solid var(--bordure-interactive);
		border-radius: var(--rayon-m);
		padding: 0 var(--esp-4);
		font-size: 17px;
		color: var(--encre);
	}
	@media (min-width: 1024px) {
		input {
			height: 48px;
		}
	}
	input::placeholder {
		color: var(--encre-attenuee);
	}
	input:focus {
		border: 2px solid var(--couleur-primaire);
		outline: none;
	}
	.en-erreur input {
		border: 2px solid var(--erreur);
	}
	.unite {
		position: absolute;
		right: var(--esp-4);
		color: var(--encre-secondaire);
		font-size: 17px;
		pointer-events: none;
	}
	.icone-erreur {
		position: absolute;
		right: var(--esp-4);
		color: var(--erreur);
		display: inline-flex;
	}
	.en-erreur .unite {
		right: 44px;
	}
	.aide {
		font-size: 13px;
		line-height: 18px;
		color: var(--encre-secondaire);
		margin-top: 6px;
	}
	.erreur {
		display: flex;
		align-items: flex-start;
		gap: 6px;
		font-size: 15px;
		line-height: 22px;
		color: var(--erreur-texte);
		margin-top: 6px;
	}
	.erreur :global(svg) {
		flex-shrink: 0;
		margin-top: 3px;
		color: var(--erreur);
	}
</style>
