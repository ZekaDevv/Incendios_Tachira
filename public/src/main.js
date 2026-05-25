import { $LINK_NAV, STYLE_DISABLE_PAGE } from './constants.js';


function SPA () {
  let currentPage = document.querySelector('.page:not(.display--none)')

  const activePage = (selectedPage) => {
    if (currentPage === selectedPage) return
  
    currentPage.classList.add(STYLE_DISABLE_PAGE)
    selectedPage.classList.remove(STYLE_DISABLE_PAGE)
  
    currentPage = selectedPage
  }
  
  $LINK_NAV.forEach($link => {
    const pageID = $link.dataset.target
    const $page = document.getElementById(pageID)
    
    if ($page !== null) $link.addEventListener('click', () => activePage($page))
  })
}

function init () {
  SPA()
  
}


init()
