// Add the same helper functions to LocationSharing component
const getUserId = () => {
  try {
    const userData = localStorage.getItem('user');
    if (userData) {
      const user = JSON.parse(userData);
      return user.id || user._id;
    }
  } catch (e) {
    console.error('Error getting user ID:', e);
  }
  return null;
};