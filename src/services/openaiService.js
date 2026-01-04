import OpenAI from 'openai';

/**
 * Analyze an image using OpenAI's GPT-5.2 Vision API
 * @param {string} base64Image - Base64 encoded image (without data:image prefix)
 * @param {string} prompt - Custom prompt for analysis
 * @param {string} apiKey - OpenAI API key
 * @param {number} maxTokens - Maximum tokens in response (ignored, using 1M)
 * @param {string} model - Model to use (default: gpt-4o)
 * @returns {Promise<string>} - AI response text
 */
export async function analyzeImage(base64Image, prompt, apiKey, maxTokens = 500, model = 'gpt-4o') {
	if (!apiKey) {
		throw new Error('API key is required');
	}

	if (!base64Image) {
		throw new Error('Image is required');
	}

	const openai = new OpenAI({
		apiKey: apiKey,
		dangerouslyAllowBrowser: true // Required for browser environment
	});

	console.log('=== OpenAI Request ===');
	console.log('Model:', model);
	console.log('Max tokens: not limited');
	console.log('Prompt length:', prompt.length);
	console.log('Image base64 length:', base64Image.length);
	console.log('Estimated image size (KB):', Math.round(base64Image.length * 0.75 / 1024));

	try {
		const startTime = Date.now();

		const response = await openai.chat.completions.create({
			model: model,
			messages: [
				{
					role: 'user',
					content: [
						{
							type: 'text',
							text: prompt
						},
						{
							type: 'image_url',
							image_url: {
								url: `data:image/jpeg;base64,${base64Image}`,
								detail: 'high'
							}
						}
					]
				}
			]
		});

		const endTime = Date.now();

		// Log token usage
		console.log('=== OpenAI Response ===');
		console.log('Response time:', endTime - startTime, 'ms');

		if (response.usage) {
			console.log('📊 TOKEN USAGE:');
			console.log('  Prompt tokens:', response.usage.prompt_tokens);
			console.log('  Completion tokens:', response.usage.completion_tokens);
			console.log('  Total tokens:', response.usage.total_tokens);

			// Also show in a more visible way
			console.table({
				'Prompt Tokens': response.usage.prompt_tokens,
				'Completion Tokens': response.usage.completion_tokens,
				'Total Tokens': response.usage.total_tokens
			});
		} else {
			console.log('Token usage info not available in response');
		}

		console.log('Response:', response);

		if (response.choices && response.choices.length > 0) {
			const content = response.choices[0].message.content;
			const totalTokens = response.usage?.total_tokens || 0;
			console.log('Response content length:', content.length);
			console.log('Total tokens used:', totalTokens);

			// Return object with response and token count
			return {
				text: content,
				totalTokens: totalTokens
			};
		}

		throw new Error('No response from AI');
	} catch (error) {
		console.error('=== OpenAI Error ===');
		console.error('Error status:', error.status);
		console.error('Error message:', error.message);
		console.error('Full error:', error);

		if (error.status === 401) {
			throw new Error('Invalid API key');
		}
		if (error.status === 429) {
			// Log more details about rate limit
			console.error('Rate limit headers:', error.headers);
			throw new Error(`Rate limit exceeded. Details: ${error.message}`);
		}
		if (error.status === 400) {
			throw new Error(`Invalid request: ${error.message}`);
		}
		throw error;
	}
}

/**
 * Test API key validity
 * @param {string} apiKey - OpenAI API key
 * @returns {Promise<boolean>} - True if valid
 */
export async function testApiKey(apiKey) {
	if (!apiKey) {
		return false;
	}

	const openai = new OpenAI({
		apiKey: apiKey,
		dangerouslyAllowBrowser: true
	});

	try {
		await openai.models.list();
		return true;
	} catch (error) {
		console.error('API key test failed:', error);
		return false;
	}
}
