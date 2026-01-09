<script lang="ts">
  import { onMount } from 'svelte';
  import { goto } from '$app/navigation';
  import { page } from '$app/stores';
  import { authStore } from '$lib/stores/auth';
  import './layout.css'

  $: user = $authStore.user;
  $: currentPath = $page.url.pathname;

  onMount(() => {
    const token = localStorage.getItem('accessToken');
    if (token && !user) {
      authStore.getCurrentUser();
    }
  });

  // Route guard logic
  $: {
    if (typeof window !== 'undefined') {
      // Protected routes (need auth)
      if (currentPath === '/dashboard' && !user) {
        goto('/login');
      }
      
      // Public routes (redirect if logged in)
      if ((currentPath === '/login' || currentPath === '/register') && user) {
        goto('/dashboard');
      }
      
      // Root redirect
      if (currentPath === '/') {
        goto(user ? '/dashboard' : '/login');
      }
    }
  }
</script>

<slot />