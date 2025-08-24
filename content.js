
function findComposeToolbar(){
	const selectors=[
		'.btC',
		'.aDh',
		'[role="toolbar"]',
		'.gU.Up'
	];

	for(const selector of selectors)
	{
     const toolbar=document.querySelector(selector);  

	 if(toolbar)
	 {
		return toolbar;
	 }
	}
	return null; // Move return null outside the loop
}

function getEmailContent(){
	const selectors=[
		'.h7',
		'.a3s.aiL',
		'.gmail_quote',
		'[role="presentation"]',
		'.gU.Up'
	];

	for(const selector of selectors)
	{
     const content=document.querySelector(selector);  

	 if(content)
	 {
		return content.innerText.trim();
	 }
	}
	return ''; // Move return outside the loop
}

function createAIButton(){
      const button=document.createElement('div');

	  button.className='T-I J-J5-Ji aoO v7 T-I-atl L3';
	  button.style.marginRight='8px';
	  button.innerHTML='AI Reply';
	  button.setAttribute('role','button');
	  button.setAttribute('data-tooltip','Generate AI Reply');

	  return button;
}

// Track if button injection is in progress to prevent duplicates
let injectionInProgress = false;

function injectButton(){
	// Prevent multiple simultaneous injections
	if (injectionInProgress) {
		console.log("Button injection already in progress, skipping...");
		return;
	}

	injectionInProgress = true;

	try {
		// Fix the typo in class name - was 'ai-reply-buttom', now 'ai-reply-button'
		const existingButton=document.querySelector('.ai-reply-button');
		if(existingButton) {
			existingButton.remove();
			console.log("Removed existing AI button");
		}

		const toolbar=findComposeToolbar();

		if(!toolbar)
		{
			console.log("Toolbar not found");
			return;
		}

		console.log("Toolbar found. Creating AI Button");
		const button=createAIButton();

		button.classList.add('ai-reply-button');

		button.addEventListener('click', async () =>{
            try{
              button.innerHTML="Generating..";
			  button.disabled=true;

			  const emailContent=getEmailContent();
			  
			  if (!emailContent) {
				throw new Error('No email content found to generate reply for');
			  }

			  const response = await fetch('https://email-generator-backend-5.onrender.com/api/email/generate', {
				  method:'POST',
				  headers:{
					  'Content-Type':'application/json',
				  },
				  body:JSON.stringify({
					  emailContent:emailContent,
					  tone:"professional"
				  })
			  });

			  if(!response.ok){
				throw new Error(`API request failed: ${response.status}`);
			  }

			  const generatedReply=await response.text();

			  const composeBox=document.querySelector('[role="textbox"][g_editable="true"]');

			  if(composeBox){
				composeBox.focus();
				document.execCommand('insertText',false,generatedReply);
			  }
			  else{
				console.error('Compose box not found');
			  }
			}catch(error){
				console.error('Error generating reply:', error);
				alert('Failed to generate reply: ' + error.message);
			}finally{
				button.innerHTML='AI Reply';
				button.disabled=false;
			}
		});

		toolbar.insertBefore(button,toolbar.firstChild);
		console.log("AI button injected successfully");
		
	} catch (error) {
		console.error('Error injecting button:', error);
	} finally {
		injectionInProgress = false;
	}
}

// Track compose windows to prevent multiple injections
const injectedComposeWindows = new Set();

const observer=new MutationObserver((mutations) =>{
	for(const mutation of mutations){
		const addedNodes=Array.from(mutation.addedNodes);

		const hasComposedElements=addedNodes.some(node =>
			node.nodeType === Node.ELEMENT_NODE && (node.matches('.aDh,.btC,[role="dialog"]')|| node.querySelector('.aDh,.btC,[role="dialog"]'))
		);

		if(hasComposedElements){
			// Find the compose window element
			const composeWindow = addedNodes.find(node => 
				node.nodeType === Node.ELEMENT_NODE && 
				(node.matches('.aDh,.btC,[role="dialog"]') || node.querySelector('.aDh,.btC,[role="dialog"]'))
			) || document.querySelector('.aDh,.btC,[role="dialog"]');
			
			if (composeWindow && !injectedComposeWindows.has(composeWindow)) {
				console.log("New compose window detected");
				injectedComposeWindows.add(composeWindow);
				setTimeout(injectButton, 500);
			}
		}
	}
});

observer.observe(document.body,{
	childList:true,
	subtree:true
});

// Clean up injected windows when they're removed
const cleanupObserver = new MutationObserver((mutations) => {
	for (const mutation of mutations) {
		const removedNodes = Array.from(mutation.removedNodes);
		
		removedNodes.forEach(node => {
			if (node.nodeType === Node.ELEMENT_NODE) {
				injectedComposeWindows.delete(node);
				// Also remove from set if it's a child of removed node
				injectedComposeWindows.forEach(window => {
					if (node.contains(window)) {
						injectedComposeWindows.delete(window);
					}
				});
			}
		});
	}
});

cleanupObserver.observe(document.body, {
	childList: true,
	subtree: true
});